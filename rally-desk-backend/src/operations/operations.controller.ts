import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, Req, UseGuards } from '@nestjs/common';
import { WriteGuard } from '../tournaments/write.guard';
import { BookingDto, CoachingBatchDto, CoachingEnrollmentDto, CoachingEnrollmentStatusDto, CoachingPaymentUpdateDto, FinanceEntryDto, InventoryItemDto, MemberDto, MembershipBatchDto, MembershipPaymentDto, StockAdjustmentDto } from './operations.dto';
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
  @Post('coaching/enrollments') enrollCoachingStudent(@Body() dto: CoachingEnrollmentDto, @Req() req: any) { return this.service.enrollCoachingStudent(dto, req.user.displayName); }
  @Get('coaching/enrollments/:id') getCoachingEnrollment(@Param('id', ParseUUIDPipe) id: string) { return this.service.getCoachingEnrollment(id); }
  @Patch('coaching/enrollments/:id/status') updateCoachingStudentStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CoachingEnrollmentStatusDto) { return this.service.updateCoachingStudentStatus(id, dto.status); }
  @Patch('coaching/enrollments/:id/payment') updateCoachingPayment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CoachingPaymentUpdateDto, @Req() req: any) { return this.service.updateCoachingPayment(id, dto, req.user.displayName); }

  @Get('membership-batches') listMembershipBatches() { return this.service.listMembershipBatches(); }
  @Post('membership-batches') createMembershipBatch(@Body() dto: MembershipBatchDto) { return this.service.createMembershipBatch(dto); }
  @Put('membership-batches/:id') updateMembershipBatch(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MembershipBatchDto) { return this.service.updateMembershipBatch(id, dto); }
  @Get('memberships/payment-summary') membershipPaymentSummary() { return this.service.membershipPaymentSummary(); }
  @Get('memberships') listMembers() { return this.service.listMembers(); }
  @Post('memberships') createMember(@Body() dto: MemberDto) { return this.service.createMember(dto); }
  @Get('memberships/:id') getMember(@Param('id', ParseUUIDPipe) id: string) { return this.service.getMember(id); }
  @Put('memberships/:id/payments') updateMemberPayment(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MembershipPaymentDto, @Req() req: any) { return this.service.updateMemberPayment(id, dto, req.user.displayName); }
  @Put('memberships/:id') updateMember(@Param('id', ParseUUIDPipe) id: string, @Body() dto: MemberDto) { return this.service.updateMember(id, dto); }

  @Get('inventory') listInventory() { return this.service.listInventory(); }
  @Post('inventory') createInventoryItem(@Body() dto: InventoryItemDto) { return this.service.createInventoryItem(dto); }
  @Patch('inventory/:id/adjust') adjustStock(@Param('id', ParseUUIDPipe) id: string, @Body() dto: StockAdjustmentDto) { return this.service.adjustStock(id, dto.delta); }

  @Get('finance/entries') listFinance() { return this.service.listFinance(); }
  @Get('finance/summary') financeSummary() { return this.service.financeSummary(); }
  @Post('finance/entries') createFinanceEntry(@Body() dto: FinanceEntryDto) { return this.service.createFinanceEntry(dto); }
}
