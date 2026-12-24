import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';
import { PlayerDto } from '../players/player.dto';
import { NullTextToNull } from '../common/null-text-to-null.decorator';

export class BookingDto {
  @IsString() @IsNotEmpty() @MaxLength(60) court: string;
  @IsDateString() bookingDate: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/) startTime: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/) endTime: string;
  @IsString() @IsNotEmpty() @MaxLength(120) customer: string;
  @IsOptional() @IsIn(['Booked', 'Maintenance', 'Cancelled']) status?: 'Booked' | 'Maintenance' | 'Cancelled';
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) price?: number;
  @IsOptional() @IsIn(['UPI', 'Card', 'Cash', 'Unpaid']) paymentMethod?: 'UPI' | 'Card' | 'Cash' | 'Unpaid';
}

export class CoachingBatchDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsString() @IsNotEmpty() @MaxLength(120) coach: string;
  @IsString() @IsNotEmpty() @MaxLength(160) schedule: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) enrolled?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(500) capacity?: number;
  @IsOptional() @IsIn(['Active', 'Inactive']) status?: 'Active' | 'Inactive';
}

export class CoachingEnrollmentDto {
  @IsUUID() batchId: string;
  @IsUUID() playerId: string;
  @IsDateString() enrolledAt: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) monthlyFee: number;
  @IsIn(['Pending', 'Paid', 'Waived']) paymentStatus: 'Pending' | 'Paid' | 'Waived';
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

export class CoachingPaymentUpdateDto {
  @IsIn(['Pending', 'Paid', 'Waived']) paymentStatus: 'Pending' | 'Paid' | 'Waived';
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) amount?: number;
  @IsOptional() @IsString() @MaxLength(255) note?: string;
}

export class CoachingEnrollmentStatusDto {
  @IsIn(['Active', 'Inactive']) status: 'Active' | 'Inactive';
}

export class MembershipBatchDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsString() @IsNotEmpty() @MaxLength(60) court: string;
  @IsString() @IsNotEmpty() @MaxLength(100) daysOfWeek: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/) startTime: string;
  @Matches(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/) endTime: string;
  @Type(() => Number) @IsInt() @Min(1) @Max(500) capacity: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) monthlyFee: number;
  @IsOptional() @IsIn(['Active', 'Inactive']) status?: 'Active' | 'Inactive';
}

export class MemberDto {
  @IsOptional() @IsUUID() playerId?: string;
  @IsOptional() @ValidateNested() @Type(() => PlayerDto) profile?: PlayerDto;
  @IsUUID() batchId: string;
  @IsDateString() joinedAt: string;
  @NullTextToNull() @IsOptional() @IsDateString() expiresAt?: string | null;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) monthlyFee: number;
  @IsIn(['Pending', 'Paid', 'Overdue', 'Waived']) paymentStatus: 'Pending' | 'Paid' | 'Overdue' | 'Waived';
  @IsIn(['Active', 'Inactive']) status: 'Active' | 'Inactive';
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

export class MembershipPaymentDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/) billingMonth: string;
  @IsIn(['Pending', 'Paid', 'Overdue', 'Waived']) paymentStatus: 'Pending' | 'Paid' | 'Overdue' | 'Waived';
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) amount: number;
  @NullTextToNull() @IsOptional() @IsDateString() paidAt?: string | null;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class InventoryItemDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name: string;
  @IsIn(['Stock', 'Rental']) kind: 'Stock' | 'Rental';
  @Type(() => Number) @IsInt() @Min(0) quantity: number;
  @Type(() => Number) @IsInt() @Min(0) reorderAt: number;
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) unitPrice?: number;
}

export class StockAdjustmentDto {
  @Type(() => Number) @IsInt() @Min(-100000) @Max(100000) delta: number;
}

export class FinanceEntryDto {
  @IsString() @IsNotEmpty() @MaxLength(160) description: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) amount: number;
  @IsIn(['Income', 'Expense']) kind: 'Income' | 'Expense';
  @IsIn(['UPI', 'Card', 'Cash', 'Other']) method: 'UPI' | 'Card' | 'Cash' | 'Other';
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) entryDate?: string;
  @IsOptional() @IsIn(['Recorded', 'Pending', 'Paid']) status?: 'Recorded' | 'Pending' | 'Paid';
}
