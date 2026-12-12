import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoachingBatch, CoachingEnrollment, CoachingPaymentHistory, CourtBooking, CourtMembership, CourtMembershipPayment, FinanceEntry, InventoryItem, MembershipBatch } from './operations.entity';
import { Player } from '../players/player.entity';
import { OperationsController } from './operations.controller';
import { OperationsService } from './operations.service';

@Module({
  imports: [TypeOrmModule.forFeature([CourtBooking, CoachingBatch, CoachingEnrollment, CoachingPaymentHistory, MembershipBatch, CourtMembership, CourtMembershipPayment, InventoryItem, FinanceEntry, Player])],
  controllers: [OperationsController],
  providers: [OperationsService],
})
export class OperationsModule {}
