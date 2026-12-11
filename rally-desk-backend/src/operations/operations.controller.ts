import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { WriteGuard } from '../tournaments/write.guard';
import { BookingDto, CoachingBatchDto, CoachingEnrollmentDto, FinanceEntryDto, InventoryItemDto, StockAdjustmentDto } from './operations.dto';
import { OperationsService } from './operations.service';

@Controller()
@UseGuards(WriteGuard)
export class OperationsController {
  constructor(private readonly service: OperationsService) {}

  @Get('bookings') listBookings() { return this.service.listBookings(); }
  @Post('bookings') createBooking(@Body() dto: BookingDto) { return this.service.createBooking(dto); }
  @Patch('bookings/:id/cancel') cancelBooking(@Param('id', ParseUUIDPipe) id: string) { return this.service.cancelBooking(id); }

  @Get('coaching/batches') listBatches() { return this.service.listBatches(); }
  @Post('coaching/batches') createBatch(@Body() dto: CoachingBatchDto) { return this.service.createBatch(dto); }
  @Put('coaching/batches/:id') updateBatch(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CoachingBatchDto) { return this.service.updateBatch(id, dto); }
  @Post('coaching/enrollments') enrollCoachingStudent(@Body() dto: CoachingEnrollmentDto) { return this.service.enrollCoachingStudent(dto); }

  @Get('inventory') listInventory() { return this.service.listInventory(); }
  @Post('inventory') createInventoryItem(@Body() dto: InventoryItemDto) { return this.service.createInventoryItem(dto); }
  @Patch('inventory/:id/adjust') adjustStock(@Param('id', ParseUUIDPipe) id: string, @Body() dto: StockAdjustmentDto) { return this.service.adjustStock(id, dto.delta); }

  @Get('finance/entries') listFinance() { return this.service.listFinance(); }
  @Get('finance/summary') financeSummary() { return this.service.financeSummary(); }
  @Post('finance/entries') createFinanceEntry(@Body() dto: FinanceEntryDto) { return this.service.createFinanceEntry(dto); }
}
