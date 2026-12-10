import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoachingBatch, CourtBooking, FinanceEntry, InventoryItem } from './operations.entity';
import { OperationsController } from './operations.controller';
import { OperationsService } from './operations.service';

@Module({
  imports: [TypeOrmModule.forFeature([CourtBooking, CoachingBatch, InventoryItem, FinanceEntry])],
  controllers: [OperationsController],
  providers: [OperationsService],
})
export class OperationsModule {}
