import { randomUUID } from 'node:crypto';
import { BeforeInsert, BeforeUpdate, Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('court_bookings')
@Index('idx_court_booking_slot', ['court', 'bookingDate', 'startTime', 'endTime'])
export class CourtBooking {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 60 }) court: string;
  @Column({ type: 'date' }) bookingDate: string;
  @Column({ type: 'time' }) startTime: string;
  @Column({ type: 'time' }) endTime: string;
  @Column({ length: 120 }) customer: string;
  @Column({ length: 20, default: 'Booked' }) status: 'Booked' | 'Maintenance' | 'Cancelled';
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 }) price: string;
  @Column({ length: 20, default: 'UPI' }) paymentMethod: 'UPI' | 'Card' | 'Cash' | 'Unpaid';
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    const now = new Date();
    this.id ??= randomUUID();
    this.createdAt ??= now;
    this.updatedAt ??= now;
  }
  @BeforeUpdate() setUpdatedAt() { this.updatedAt = new Date(); }
}

@Entity('coaching_batches')
export class CoachingBatch {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 120 }) name: string;
  @Column({ length: 120 }) coach: string;
  @Column({ length: 160 }) schedule: string;
  @Column({ type: 'int', default: 0 }) enrolled: number;
  @Column({ type: 'int', default: 20 }) capacity: number;
  @Column({ length: 20, default: 'Active' }) status: 'Active' | 'Inactive';
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    const now = new Date();
    this.id ??= randomUUID();
    this.createdAt ??= now;
    this.updatedAt ??= now;
  }
  @BeforeUpdate() setUpdatedAt() { this.updatedAt = new Date(); }
}

@Entity('coaching_enrollments')
@Index('idx_coaching_enrollment_batch_player', ['batchId', 'playerId'])
export class CoachingEnrollment {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) batchId: string;
  @Column({ type: 'char', length: 36 }) playerId: string;
  @Column({ type: 'date' }) enrolledAt: string;
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 }) monthlyFee: string;
  @Column({ length: 20, default: 'Pending' }) paymentStatus: 'Pending' | 'Paid' | 'Waived';
  @Column({ length: 500, default: '' }) notes: string;
  @Column({ length: 20, default: 'Active' }) status: 'Active' | 'Inactive' | 'Withdrawn';
  @CreateDateColumn() createdAt: Date;
  @BeforeInsert() setInsertDefaults() {
    this.id ??= randomUUID();
    this.createdAt ??= new Date();
  }
}

@Entity('coaching_payment_history')
@Index('idx_coaching_payment_enrollment_date', ['enrollmentId', 'recordedAt'])
export class CoachingPaymentHistory {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) enrollmentId: string;
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 }) amount: string;
  @Column({ length: 20 }) paymentStatus: 'Pending' | 'Paid' | 'Waived';
  @Column({ length: 255, default: '' }) note: string;
  @Column({ length: 254, default: 'System' }) recordedBy: string;
  @CreateDateColumn({ type: 'datetime', precision: 6 }) recordedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    this.id ??= randomUUID();
    this.recordedAt ??= new Date();
  }
}

@Entity('membership_batches')
export class MembershipBatch {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 120 }) name: string;
  @Column({ length: 60 }) court: string;
  @Column({ length: 100 }) daysOfWeek: string;
  @Column({ type: 'time' }) startTime: string;
  @Column({ type: 'time' }) endTime: string;
  @Column({ type: 'int', default: 20 }) capacity: number;
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 }) monthlyFee: string;
  @Column({ length: 20, default: 'Active' }) status: 'Active' | 'Inactive';
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    const now = new Date();
    this.id ??= randomUUID();
    this.createdAt ??= now;
    this.updatedAt ??= now;
  }
  @BeforeUpdate() setUpdatedAt() { this.updatedAt = new Date(); }
}

@Entity('court_memberships')
@Index('uq_court_membership_player', ['playerId'], { unique: true })
export class CourtMembership {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) playerId: string;
  @Column({ type: 'char', length: 36 }) batchId: string;
  @Column({ type: 'date' }) joinedAt: string;
  @Column({ type: 'date', nullable: true }) expiresAt: string | null;
  @Column({ type: 'decimal', precision: 10, scale: 2 }) monthlyFee: string;
  @Column({ length: 20, default: 'Pending' }) paymentStatus: 'Pending' | 'Paid' | 'Overdue' | 'Waived';
  @Column({ length: 20, default: 'Active' }) status: 'Active' | 'Inactive';
  @Column({ length: 500, default: '' }) notes: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    const now = new Date();
    this.id ??= randomUUID();
    this.createdAt ??= now;
    this.updatedAt ??= now;
  }
  @BeforeUpdate() setUpdatedAt() { this.updatedAt = new Date(); }
}

@Entity('court_membership_payments')
@Index('uq_membership_payment_month', ['membershipId', 'billingMonth'], { unique: true })
@Index('idx_membership_payment_due', ['membershipId', 'dueDate'])
export class CourtMembershipPayment {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) membershipId: string;
  @Column({ type: 'char', length: 7 }) billingMonth: string;
  @Column({ type: 'date' }) dueDate: string;
  @Column({ type: 'decimal', precision: 10, scale: 2 }) amount: string;
  @Column({ length: 20, default: 'Pending' }) paymentStatus: 'Pending' | 'Paid' | 'Overdue' | 'Waived';
  @Column({ type: 'date', nullable: true }) paidAt: string | null;
  @Column({ length: 500, default: '' }) note: string;
  @Column({ length: 120, default: 'System' }) recordedBy: string;
  @CreateDateColumn() recordedAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    const now = new Date();
    this.id ??= randomUUID();
    this.recordedAt ??= now;
    this.updatedAt ??= now;
  }
  @BeforeUpdate() setUpdatedAt() { this.updatedAt = new Date(); }
}

@Entity('inventory_items')
export class InventoryItem {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 120, unique: true }) name: string;
  @Column({ length: 20, default: 'Stock' }) kind: 'Stock' | 'Rental';
  @Column({ type: 'int', default: 0 }) quantity: number;
  @Column({ type: 'int', default: 5 }) reorderAt: number;
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 }) unitPrice: string;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    const now = new Date();
    this.id ??= randomUUID();
    this.createdAt ??= now;
    this.updatedAt ??= now;
  }
  @BeforeUpdate() setUpdatedAt() { this.updatedAt = new Date(); }
}

@Entity('finance_entries')
export class FinanceEntry {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 160 }) description: string;
  @Column({ type: 'decimal', precision: 12, scale: 2 }) amount: string;
  @Column({ length: 20 }) kind: 'Income' | 'Expense';
  @Column({ length: 20 }) method: 'UPI' | 'Card' | 'Cash' | 'Other';
  @Column({ type: 'date' }) entryDate: string;
  @Column({ length: 30, default: 'Recorded' }) status: 'Recorded' | 'Pending' | 'Paid';
  @CreateDateColumn() createdAt: Date;
  @BeforeInsert() setInsertDefaults() {
    this.id ??= randomUUID();
    this.createdAt ??= new Date();
  }
}
