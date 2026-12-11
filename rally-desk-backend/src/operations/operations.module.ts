import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoachingBatch, CoachingEnrollment, CourtBooking, FinanceEntry, InventoryItem } from './operations.entity';
import { Player } from '../players/player.entity';
import { OperationsController } from './operations.controller';
import { OperationsService } from './operations.service';

@Module({
  imports: [TypeOrmModule.forFeature([CourtBooking, CoachingBatch, CoachingEnrollment, InventoryItem, FinanceEntry, Player])],
  controllers: [OperationsController],
  providers: [OperationsService],
})
export class OperationsModule {}
