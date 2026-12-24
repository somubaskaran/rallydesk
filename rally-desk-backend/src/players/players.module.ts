import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Player } from './player.entity';
import { PlayersController } from './players.controller';
import { PlayersService } from './players.service';
import { Tournament, TournamentEvent } from '../tournaments/tournament.entity';
import { TournamentRegistration } from '../tournaments/draw.entity';

@Module({ imports: [TypeOrmModule.forFeature([Player, Tournament, TournamentEvent, TournamentRegistration])], controllers: [PlayersController], providers: [PlayersService] })
export class PlayersModule {}
