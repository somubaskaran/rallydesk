import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, MoreThan, MoreThanOrEqual, Repository } from 'typeorm';
import { BookingDto, CoachingBatchDto, CoachingEnrollmentDto, CoachingPaymentUpdateDto, FinanceEntryDto, InventoryItemDto, MemberDto, MembershipBatchDto, MembershipPaymentDto } from './operations.dto';
import { CoachingBatch, CoachingEnrollment, CoachingPaymentHistory, CourtBooking, CourtMembership, CourtMembershipPayment, FinanceEntry, InventoryItem, MembershipBatch } from './operations.entity';
import { Player } from '../players/player.entity';

@Injectable()
export class OperationsService {
  constructor(
    @InjectRepository(CourtBooking) private readonly bookings: Repository<CourtBooking>,
    @InjectRepository(CoachingBatch) private readonly batches: Repository<CoachingBatch>,
    @InjectRepository(CoachingEnrollment) private readonly coachingEnrollments: Repository<CoachingEnrollment>,
    @InjectRepository(CoachingPaymentHistory) private readonly coachingPaymentHistory: Repository<CoachingPaymentHistory>,
    @InjectRepository(Player) private readonly players: Repository<Player>,
    @InjectRepository(MembershipBatch) private readonly membershipBatches: Repository<MembershipBatch>,
    @InjectRepository(CourtMembership) private readonly memberships: Repository<CourtMembership>,
    @InjectRepository(CourtMembershipPayment) private readonly membershipPayments: Repository<CourtMembershipPayment>,
    @InjectRepository(InventoryItem) private readonly inventory: Repository<InventoryItem>,
    @InjectRepository(FinanceEntry) private readonly finance: Repository<FinanceEntry>,
  ) {}

  listBookings() {
    return this.bookings.createQueryBuilder('booking')
      .orderBy('booking.createdAt', 'DESC')
      .addOrderBy('booking.id', 'DESC')
      .getMany();
  }
  async createBooking(dto: BookingDto) {
    if (dto.endTime <= dto.startTime) throw new BadRequestException('endTime must be after startTime.');
    const status = dto.status ?? 'Booked';
    if (status !== 'Cancelled') {
      const day = this.weekday(dto.bookingDate);
      const recurringBatches = await this.membershipBatches.find({ where: { court: dto.court, status: 'Active' } });
      const membershipConflict = recurringBatches.some((batch) => batch.daysOfWeek.split(',').includes(day)
        && batch.startTime < this.normalizeTime(dto.endTime) && batch.endTime > this.normalizeTime(dto.startTime));
      if (membershipConflict) throw new ConflictException('This court and time are reserved for a recurring member batch.');
      const conflict = await this.bookings.findOne({ where: {
        court: dto.court, bookingDate: dto.bookingDate, status: In(['Booked', 'Maintenance']),
        startTime: LessThan(dto.endTime), endTime: MoreThan(dto.startTime),
      } });
      if (conflict) throw new ConflictException('This court already has a booking during that time.');
    }
    return this.bookings.save(this.bookings.create({ ...dto, status, price: (dto.price ?? 0).toFixed(2), paymentMethod: dto.paymentMethod ?? 'Unpaid' }));
  }
  async cancelBooking(id: string) {
    const booking = await this.bookings.findOneBy({ id });
    if (!booking) throw new NotFoundException('Booking not found.');
    booking.status = 'Cancelled';
    return this.bookings.save(booking);
  }

  async listBatches() {
    const batches = await this.batches.createQueryBuilder('batch')
      .orderBy('batch.createdAt', 'DESC')
      .addOrderBy('batch.id', 'DESC')
      .getMany();
    const enrollments = await this.coachingEnrollments.createQueryBuilder('enrollment')
      .orderBy('enrollment.createdAt', 'DESC')
      .addOrderBy('enrollment.id', 'DESC')
      .getMany();
    const playerIds = [...new Set(enrollments.map((enrollment) => enrollment.playerId))];
    const players = playerIds.length ? await this.players.findBy(playerIds.map((id) => ({ id }))) : [];
    return batches.map((batch) => {
      const students = enrollments.filter((enrollment) => enrollment.batchId === batch.id).map((enrollment) => ({
        ...enrollment,
        student: players.find((player) => player.id === enrollment.playerId) ?? null,
      }));
      return { ...batch, enrolled: students.filter((student) => student.status === 'Active').length, students };
    });
  }
  createBatch(dto: CoachingBatchDto) { return this.batches.save(this.batches.create(dto)); }
  async updateBatch(id: string, dto: CoachingBatchDto) {
    const batch = await this.batches.findOneBy({ id });
    if (!batch) throw new NotFoundException('Coaching batch not found.');
    if (dto.enrolled !== undefined && dto.capacity !== undefined && dto.enrolled > dto.capacity) throw new BadRequestException('Enrolled players cannot exceed capacity.');
    Object.assign(batch, dto);
    if (batch.enrolled > batch.capacity) throw new BadRequestException('Enrolled players cannot exceed capacity.');
    return this.batches.save(batch);
  }

  async enrollCoachingStudent(dto: CoachingEnrollmentDto, recordedBy: string) {
    const [batch, player] = await Promise.all([
      this.batches.findOneBy({ id: dto.batchId, status: 'Active' }),
      this.players.findOneBy({ id: dto.playerId }),
    ]);
    if (!batch) throw new NotFoundException('Active coaching batch not found.');
    if (!player) throw new NotFoundException('Student profile not found. Add the student in Players first.');
    const duplicate = await this.coachingEnrollments.findOneBy({ batchId: batch.id, playerId: player.id, status: 'Active' });
    if (duplicate) throw new ConflictException('This student is already enrolled in the selected batch.');
    const enrolled = await this.coachingEnrollments.countBy({ batchId: batch.id, status: 'Active' });
    if (enrolled >= batch.capacity) throw new ConflictException('This coaching batch has reached its capacity.');
    const record = this.coachingEnrollments.create({
      batchId: batch.id,
      playerId: player.id,
      enrolledAt: dto.enrolledAt,
      monthlyFee: dto.monthlyFee.toFixed(2),
      paymentStatus: dto.paymentStatus,
      notes: dto.notes?.trim() ?? '',
      status: 'Active',
    });
    await this.coachingEnrollments.save(record);
    await this.coachingPaymentHistory.save(this.coachingPaymentHistory.create({
      enrollmentId: record.id,
      amount: dto.paymentStatus === 'Paid' ? dto.monthlyFee.toFixed(2) : '0.00',
      paymentStatus: dto.paymentStatus,
      note: 'Initial status at enrollment',
      recordedBy,
    }));
    batch.enrolled = enrolled + 1;
    await this.batches.save(batch);
    return { ...record, student: player };
  }

  async getCoachingEnrollment(id: string) {
    const enrollment = await this.coachingEnrollments.findOneBy({ id });
    if (!enrollment) throw new NotFoundException('Coaching student enrollment not found.');
    const [student, batch, paymentHistory] = await Promise.all([
      this.players.findOneBy({ id: enrollment.playerId }),
      this.batches.findOneBy({ id: enrollment.batchId }),
      this.coachingPaymentHistory.find({ where: { enrollmentId: id }, order: { recordedAt: 'DESC' } }),
    ]);
    return { ...enrollment, student, batch, paymentHistory };
  }

  async updateCoachingStudentStatus(id: string, status: 'Active' | 'Inactive') {
    const enrollment = await this.coachingEnrollments.findOneBy({ id });
    if (!enrollment) throw new NotFoundException('Coaching student enrollment not found.');
    const batch = await this.batches.findOneBy({ id: enrollment.batchId });
    if (!batch) throw new NotFoundException('Coaching batch not found.');
    if (status === 'Active' && enrollment.status !== 'Active') {
      if (batch.status !== 'Active') throw new ConflictException('Activate the coaching batch before reactivating this student.');
      const activeCount = await this.coachingEnrollments.countBy({ batchId: batch.id, status: 'Active' });
      if (activeCount >= batch.capacity) throw new ConflictException('This batch is full. Increase its capacity before reactivating this student.');
    }
    enrollment.status = status;
    await this.coachingEnrollments.save(enrollment);
    batch.enrolled = await this.coachingEnrollments.countBy({ batchId: batch.id, status: 'Active' });
    await this.batches.save(batch);
    return this.getCoachingEnrollment(id);
  }

  async updateCoachingPayment(id: string, dto: CoachingPaymentUpdateDto, recordedBy: string) {
    const enrollment = await this.coachingEnrollments.findOneBy({ id, status: 'Active' });
    if (!enrollment) throw new NotFoundException('Active coaching enrollment not found.');
    enrollment.paymentStatus = dto.paymentStatus;
    await this.coachingEnrollments.save(enrollment);
    await this.coachingPaymentHistory.save(this.coachingPaymentHistory.create({
      enrollmentId: enrollment.id,
      amount: dto.paymentStatus === 'Paid' ? Number(dto.amount ?? enrollment.monthlyFee).toFixed(2) : '0.00',
      paymentStatus: dto.paymentStatus,
      note: dto.note?.trim() ?? '',
      recordedBy,
    }));
    return this.getCoachingEnrollment(id);
  }

  async listMembershipBatches() {
    const batches = await this.membershipBatches.createQueryBuilder('batch')
      .orderBy('batch.createdAt', 'DESC')
      .addOrderBy('batch.id', 'DESC')
      .getMany();
    const counts = await this.memberships.createQueryBuilder('membership')
      .select('membership.batchId', 'batchId').addSelect('COUNT(*)', 'count')
      .where('membership.status = :status', { status: 'Active' }).groupBy('membership.batchId')
      .getRawMany<{ batchId: string; count: string }>();
    return batches.map((batch) => ({ ...batch, memberCount: Number(counts.find((row) => row.batchId === batch.id)?.count ?? 0) }));
  }

  async createMembershipBatch(dto: MembershipBatchDto) {
    const normalized = { ...dto, daysOfWeek: this.normalizeDays(dto.daysOfWeek), startTime: this.normalizeTime(dto.startTime), endTime: this.normalizeTime(dto.endTime) };
    await this.validateMembershipBatch(normalized);
    return this.membershipBatches.save(this.membershipBatches.create({ ...normalized, monthlyFee: dto.monthlyFee.toFixed(2), status: dto.status ?? 'Active' }));
  }

  async updateMembershipBatch(id: string, dto: MembershipBatchDto) {
    const batch = await this.membershipBatches.findOneBy({ id });
    if (!batch) throw new NotFoundException('Court membership batch not found.');
    const normalized = { ...dto, daysOfWeek: this.normalizeDays(dto.daysOfWeek), startTime: this.normalizeTime(dto.startTime), endTime: this.normalizeTime(dto.endTime) };
    await this.validateMembershipBatch(normalized, id);
    const activeMembers = await this.memberships.countBy({ batchId: id, status: 'Active' });
    if (activeMembers > dto.capacity) throw new ConflictException('Batch capacity cannot be lower than its current active membership count.');
    Object.assign(batch, normalized, { monthlyFee: dto.monthlyFee.toFixed(2) });
    return this.membershipBatches.save(batch);
  }

  async listMembers() {
    const records = await this.memberships.createQueryBuilder('membership')
      .orderBy('membership.createdAt', 'DESC')
      .addOrderBy('membership.id', 'DESC')
      .getMany();
    const playerIds = [...new Set(records.map((record) => record.playerId))];
    const batchIds = [...new Set(records.map((record) => record.batchId))];
    const [players, batches] = await Promise.all([
      playerIds.length ? this.players.findBy(playerIds.map((id) => ({ id }))) : Promise.resolve([]),
      batchIds.length ? this.membershipBatches.findBy(batchIds.map((id) => ({ id }))) : Promise.resolve([]),
    ]);
    return records.map((record) => ({ ...record, player: players.find((player) => player.id === record.playerId) ?? null, batch: batches.find((batch) => batch.id === record.batchId) ?? null }));
  }

  async membershipPaymentSummary() {
    const memberships = await this.memberships.find();
    if (memberships.length) {
      const existingPayments = await this.membershipPayments.find();
      const paymentsByMembership = new Map<string, CourtMembershipPayment[]>();
      for (const payment of existingPayments) {
        const payments = paymentsByMembership.get(payment.membershipId) ?? [];
        payments.push(payment);
        paymentsByMembership.set(payment.membershipId, payments);
      }
      const today = new Date().toISOString().slice(0, 10);
      const changes = memberships.flatMap((membership) =>
        this.membershipPaymentChanges(membership, paymentsByMembership.get(membership.id) ?? [], today));
      if (changes.length) await this.membershipPayments.save(changes);
    }

    const monthly = await this.membershipPayments.createQueryBuilder('payment')
      .select('payment.billingMonth', 'period')
      .addSelect("COUNT(DISTINCT CASE WHEN payment.paymentStatus = 'Paid' THEN payment.membershipId END)", 'paidMemberCount')
      .addSelect("COALESCE(SUM(CASE WHEN payment.paymentStatus = 'Paid' THEN payment.amount ELSE 0 END), 0)", 'paidAmount')
      .addSelect("COUNT(DISTINCT CASE WHEN payment.paymentStatus IN ('Pending', 'Overdue') THEN payment.membershipId END)", 'pendingMemberCount')
      .addSelect("COALESCE(SUM(CASE WHEN payment.paymentStatus IN ('Pending', 'Overdue') THEN payment.amount ELSE 0 END), 0)", 'pendingAmount')
      .groupBy('payment.billingMonth')
      .orderBy('payment.billingMonth', 'ASC')
      .getRawMany();
    const yearly = await this.membershipPayments.createQueryBuilder('payment')
      .select('SUBSTRING(payment.billingMonth, 1, 4)', 'period')
      .addSelect("COUNT(DISTINCT CASE WHEN payment.paymentStatus = 'Paid' THEN payment.membershipId END)", 'paidMemberCount')
      .addSelect("COALESCE(SUM(CASE WHEN payment.paymentStatus = 'Paid' THEN payment.amount ELSE 0 END), 0)", 'paidAmount')
      .addSelect("COUNT(DISTINCT CASE WHEN payment.paymentStatus IN ('Pending', 'Overdue') THEN payment.membershipId END)", 'pendingMemberCount')
      .addSelect("COALESCE(SUM(CASE WHEN payment.paymentStatus IN ('Pending', 'Overdue') THEN payment.amount ELSE 0 END), 0)", 'pendingAmount')
      .groupBy('SUBSTRING(payment.billingMonth, 1, 4)')
      .orderBy('period', 'ASC')
      .getRawMany();
    return { monthly, yearly };
  }

  async createMember(dto: MemberDto) {
    const batch = await this.membershipBatches.findOneBy({ id: dto.batchId, status: 'Active' });
    if (!batch) throw new NotFoundException('Active court membership batch not found.');
    const activeCount = await this.memberships.countBy({ batchId: batch.id, status: 'Active' });
    if (dto.status === 'Active' && activeCount >= batch.capacity) throw new ConflictException('This court batch has reached capacity.');
    this.validateMembershipDates(dto.joinedAt, dto.expiresAt ?? null);

    let player: Player | null = null;
    if (dto.playerId) {
      player = await this.players.findOneBy({ id: dto.playerId });
      if (!player) throw new NotFoundException('Player profile not found.');
      if (await this.memberships.findOneBy({ playerId: player.id })) throw new ConflictException('This player already has a court membership. Edit the existing member record.');
      if (dto.profile) Object.assign(player, dto.profile);
      if (dto.profile) await this.players.save(player);
    } else if (dto.profile) {
      player = await this.players.save(this.players.create(dto.profile));
    } else {
      throw new BadRequestException('Select an existing player or enter a new member profile.');
    }
    if (!dto.playerId && await this.memberships.findOneBy({ playerId: player.id })) throw new ConflictException('This player already has a court membership. Edit the existing member record.');

    const membership = await this.memberships.save(this.memberships.create({
      playerId: player.id, batchId: batch.id, joinedAt: dto.joinedAt, expiresAt: dto.expiresAt ?? null,
      monthlyFee: dto.monthlyFee.toFixed(2), paymentStatus: dto.paymentStatus, status: dto.status, notes: dto.notes?.trim() ?? '',
    }));
    await this.ensureMembershipPayments(membership);
    return { ...membership, player, batch };
  }

  async updateMember(id: string, dto: MemberDto) {
    const membership = await this.memberships.findOneBy({ id });
    if (!membership) throw new NotFoundException('Court member not found.');
    const [batch, player] = await Promise.all([
      this.membershipBatches.findOneBy({ id: dto.batchId }),
      this.players.findOneBy({ id: membership.playerId }),
    ]);
    if (!batch || !player) throw new NotFoundException('Member or court batch not found.');
    this.validateMembershipDates(dto.joinedAt, dto.expiresAt ?? null);
    if (dto.status === 'Active' && membership.status !== 'Active') {
      if (batch.status !== 'Active') throw new ConflictException('Activate the court batch before activating this member.');
      const activeCount = await this.memberships.countBy({ batchId: batch.id, status: 'Active' });
      if (activeCount >= batch.capacity) throw new ConflictException('This court batch has reached capacity.');
    }
    if (dto.status === 'Active' && batch.id !== membership.batchId) {
      if (batch.status !== 'Active') throw new ConflictException('Select an active court batch.');
      const activeCount = await this.memberships.countBy({ batchId: batch.id, status: 'Active' });
      if (activeCount >= batch.capacity) throw new ConflictException('This court batch has reached capacity.');
    }
    if (dto.profile) Object.assign(player, dto.profile);
    await this.players.save(player);
    Object.assign(membership, {
      batchId: batch.id, joinedAt: dto.joinedAt, expiresAt: dto.expiresAt ?? null,
      monthlyFee: dto.monthlyFee.toFixed(2), status: dto.status, notes: dto.notes?.trim() ?? '',
    });
    await this.memberships.save(membership);
    await this.ensureMembershipPayments(membership);
    return { ...membership, player, batch };
  }

  async getMember(id: string) {
    const membership = await this.memberships.findOneBy({ id });
    if (!membership) throw new NotFoundException('Court member not found.');
    const [player, batch] = await Promise.all([
      this.players.findOneBy({ id: membership.playerId }),
      this.membershipBatches.findOneBy({ id: membership.batchId }),
    ]);
    const payments = await this.ensureMembershipPayments(membership);
    return { ...membership, player, batch, payments };
  }

  async updateMemberPayment(id: string, dto: MembershipPaymentDto, recordedBy: string) {
    const membership = await this.memberships.findOneBy({ id });
    if (!membership) throw new NotFoundException('Court member not found.');
    await this.ensureMembershipPayments(membership);
    const payment = await this.membershipPayments.findOneBy({ membershipId: id, billingMonth: dto.billingMonth });
    if (!payment) throw new BadRequestException('That billing month is outside this membership period.');
    payment.paymentStatus = dto.paymentStatus;
    payment.amount = dto.amount.toFixed(2);
    payment.paidAt = dto.paymentStatus === 'Paid' ? (dto.paidAt ?? new Date().toISOString().slice(0, 10)) : null;
    payment.note = dto.note?.trim() ?? '';
    payment.recordedBy = recordedBy;
    await this.membershipPayments.save(payment);
    if (dto.billingMonth === new Date().toISOString().slice(0, 7)) {
      membership.paymentStatus = dto.paymentStatus;
      await this.memberships.save(membership);
    }
    return this.getMember(id);
  }

  private normalizeDays(value: string) {
    const allowed = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const requested = value.split(',').map((day) => day.trim()).filter(Boolean);
    if (!requested.length || requested.some((day) => !allowed.includes(day))) throw new BadRequestException('Select one or more weekdays using Mon, Tue, Wed, Thu, Fri, Sat, Sun.');
    return allowed.filter((day) => requested.includes(day)).join(',');
  }

  private normalizeTime(value: string) { return value.length === 5 ? `${value}:00` : value; }

  private async validateMembershipBatch(dto: MembershipBatchDto, excludeId?: string) {
    if (dto.endTime <= dto.startTime) throw new BadRequestException('Batch end time must be later than start time.');
    if ((dto.status ?? 'Active') !== 'Active') return;
    const days = new Set(dto.daysOfWeek.split(','));
    const others = await this.membershipBatches.find({ where: { court: dto.court, status: 'Active' } });
    const overlap = others.some((other) => other.id !== excludeId && other.startTime < dto.endTime && other.endTime > dto.startTime && other.daysOfWeek.split(',').some((day) => days.has(day)));
    if (overlap) throw new ConflictException('This court already has an overlapping recurring batch on one or more selected days.');
    const today = new Date().toISOString().slice(0, 10);
    const upcomingBookings = await this.bookings.find({ where: { court: dto.court, status: In(['Booked', 'Maintenance']), bookingDate: MoreThanOrEqual(today) } });
    const bookingConflict = upcomingBookings.some((booking) => days.has(this.weekday(booking.bookingDate))
      && this.normalizeTime(booking.startTime) < dto.endTime && this.normalizeTime(booking.endTime) > dto.startTime);
    if (bookingConflict) throw new ConflictException('This recurring batch overlaps an existing upcoming court booking or maintenance block.');
  }

  private weekday(date: string) { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(`${date.slice(0, 10)}T12:00:00`).getDay()]; }

  private validateMembershipDates(joinedAt: string, expiresAt: string | null) {
    if (expiresAt && expiresAt < joinedAt) throw new BadRequestException('Membership expiry must be on or after the start date.');
  }

  private async ensureMembershipPayments(membership: CourtMembership) {
    const today = new Date().toISOString().slice(0, 10);
    const currentMonth = today.slice(0, 7);
    const existing = await this.membershipPayments.find({ where: { membershipId: membership.id } });
    const toSave = this.membershipPaymentChanges(membership, existing, today);
    if (toSave.length) await this.membershipPayments.save(toSave);
    const payments = await this.membershipPayments.createQueryBuilder('payment')
      .where('payment.membershipId = :membershipId', { membershipId: membership.id })
      .orderBy('payment.recordedAt', 'DESC')
      .addOrderBy('payment.id', 'DESC')
      .getMany();
    const currentPayment = payments.find((payment) => payment.billingMonth === currentMonth);
    if (currentPayment && membership.paymentStatus !== currentPayment.paymentStatus) {
      membership.paymentStatus = currentPayment.paymentStatus;
      await this.memberships.save(membership);
    }
    return payments;
  }

  private membershipPaymentChanges(membership: CourtMembership, existing: CourtMembershipPayment[], today: string) {
    const startMonth = membership.joinedAt.slice(0, 7);
    const currentMonth = today.slice(0, 7);
    const endMonth = membership.expiresAt?.slice(0, 7) ?? this.addMonths(currentMonth, 11);
    const latestMonth = endMonth < startMonth ? startMonth : endMonth;
    const byMonth = new Map(existing.map((payment) => [payment.billingMonth, payment]));
    const day = Number(membership.joinedAt.slice(8, 10));
    const changes: CourtMembershipPayment[] = [];

    for (let month = startMonth; month <= latestMonth; month = this.addMonths(month, 1)) {
      const dueDate = this.monthDueDate(month, day);
      const payment = byMonth.get(month);
      if (!payment) {
        const isInitialMonth = month === startMonth;
        changes.push(this.membershipPayments.create({
          membershipId: membership.id,
          billingMonth: month,
          dueDate,
          amount: membership.monthlyFee,
          paymentStatus: isInitialMonth ? membership.paymentStatus : 'Pending',
          paidAt: isInitialMonth && membership.paymentStatus === 'Paid' ? today : null,
          note: isInitialMonth ? 'Initial membership payment status' : '',
          recordedBy: 'System',
        }));
      } else {
        let changed = false;
        if (payment.paymentStatus !== 'Paid' && payment.amount !== membership.monthlyFee) {
          payment.amount = membership.monthlyFee;
          changed = true;
        }
        if (payment.paymentStatus === 'Pending' && dueDate < today) {
          payment.paymentStatus = 'Overdue';
          changed = true;
        }
        if (payment.dueDate !== dueDate) {
          payment.dueDate = dueDate;
          changed = true;
        }
        if (changed) changes.push(payment);
      }
    }
    return changes;
  }

  private addMonths(month: string, count: number) {
    const [year, monthNumber] = month.split('-').map(Number);
    const date = new Date(Date.UTC(year, monthNumber - 1 + count, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  }

  private monthDueDate(month: string, desiredDay: number) {
    const [year, monthNumber] = month.split('-').map(Number);
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    return `${month}-${String(Math.min(desiredDay, lastDay)).padStart(2, '0')}`;
  }

  listInventory() {
    return this.inventory.createQueryBuilder('item')
      .orderBy('item.createdAt', 'DESC')
      .addOrderBy('item.id', 'DESC')
      .getMany();
  }
  createInventoryItem(dto: InventoryItemDto) { return this.inventory.save(this.inventory.create({ ...dto, unitPrice: (dto.unitPrice ?? 0).toFixed(2) })); }
  async adjustStock(id: string, delta: number) {
    const item = await this.inventory.findOneBy({ id });
    if (!item) throw new NotFoundException('Inventory item not found.');
    const next = item.quantity + delta;
    if (next < 0) throw new BadRequestException('Stock cannot be negative.');
    item.quantity = next;
    return this.inventory.save(item);
  }

  listFinance() {
    return this.finance.createQueryBuilder('entry')
      .orderBy('entry.createdAt', 'DESC')
      .addOrderBy('entry.id', 'DESC')
      .getMany();
  }
  createFinanceEntry(dto: FinanceEntryDto) {
    return this.finance.save(this.finance.create({ ...dto, amount: dto.amount.toFixed(2), entryDate: dto.entryDate ?? new Date().toISOString().slice(0, 10), status: dto.status ?? 'Recorded' }));
  }
  async financeSummary() {
    const rows = await this.finance.find();
    const income = rows.filter((row) => row.kind === 'Income').reduce((sum, row) => sum + Number(row.amount), 0);
    const expenses = rows.filter((row) => row.kind === 'Expense').reduce((sum, row) => sum + Number(row.amount), 0);
    return { income: income.toFixed(2), expenses: expenses.toFixed(2), net: (income - expenses).toFixed(2), entries: rows.length };
  }
}
