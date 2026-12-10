import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThan, MoreThan, Repository } from 'typeorm';
import { BookingDto, CoachingBatchDto, FinanceEntryDto, InventoryItemDto } from './operations.dto';
import { CoachingBatch, CourtBooking, FinanceEntry, InventoryItem } from './operations.entity';

@Injectable()
export class OperationsService {
  constructor(
    @InjectRepository(CourtBooking) private readonly bookings: Repository<CourtBooking>,
    @InjectRepository(CoachingBatch) private readonly batches: Repository<CoachingBatch>,
    @InjectRepository(InventoryItem) private readonly inventory: Repository<InventoryItem>,
    @InjectRepository(FinanceEntry) private readonly finance: Repository<FinanceEntry>,
  ) {}

  listBookings() { return this.bookings.find({ order: { bookingDate: 'ASC', startTime: 'ASC' } }); }
  async createBooking(dto: BookingDto) {
    if (dto.endTime <= dto.startTime) throw new BadRequestException('endTime must be after startTime.');
    const status = dto.status ?? 'Booked';
    if (status !== 'Cancelled') {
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

  listBatches() { return this.batches.find({ order: { name: 'ASC' } }); }
  createBatch(dto: CoachingBatchDto) { return this.batches.save(this.batches.create(dto)); }
  async updateBatch(id: string, dto: CoachingBatchDto) {
    const batch = await this.batches.findOneBy({ id });
    if (!batch) throw new NotFoundException('Coaching batch not found.');
    if (dto.enrolled !== undefined && dto.capacity !== undefined && dto.enrolled > dto.capacity) throw new BadRequestException('Enrolled players cannot exceed capacity.');
    Object.assign(batch, dto);
    if (batch.enrolled > batch.capacity) throw new BadRequestException('Enrolled players cannot exceed capacity.');
    return this.batches.save(batch);
  }

  listInventory() { return this.inventory.find({ order: { name: 'ASC' } }); }
  createInventoryItem(dto: InventoryItemDto) { return this.inventory.save(this.inventory.create({ ...dto, unitPrice: (dto.unitPrice ?? 0).toFixed(2) })); }
  async adjustStock(id: string, delta: number) {
    const item = await this.inventory.findOneBy({ id });
    if (!item) throw new NotFoundException('Inventory item not found.');
    const next = item.quantity + delta;
    if (next < 0) throw new BadRequestException('Stock cannot be negative.');
    item.quantity = next;
    return this.inventory.save(item);
  }

  listFinance() { return this.finance.find({ order: { entryDate: 'DESC', createdAt: 'DESC' } }); }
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
