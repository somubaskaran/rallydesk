import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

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
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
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
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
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
  @Column({ length: 20, default: 'Active' }) status: 'Active' | 'Withdrawn';
  @CreateDateColumn() createdAt: Date;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
}

@Entity('inventory_items')
export class InventoryItem {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 120, unique: true }) name: string;
  @Column({ length: 20, default: 'Stock' }) kind: 'Stock' | 'Rental';
  @Column({ type: 'int', default: 0 }) quantity: number;
  @Column({ type: 'int', default: 5 }) reorderAt: number;
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 }) unitPrice: string;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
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
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
}
