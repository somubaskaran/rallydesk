import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tournament, TournamentEvent } from './tournament.entity';
import { TournamentDraw, TournamentMatch, TournamentMatchPoint, TournamentRegistration } from './draw.entity';
import { TournamentsController } from './tournaments.controller';
import { TournamentsService } from './tournaments.service';
import { TournamentDrawService } from './tournament-draw.service';
import { Player } from '../players/player.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Tournament, TournamentEvent, TournamentRegistration, TournamentDraw, TournamentMatch, TournamentMatchPoint, Player])],
  controllers: [TournamentsController],
  providers: [TournamentsService, TournamentDrawService],
})
export class TournamentsModule {}
