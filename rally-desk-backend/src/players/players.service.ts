import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { TournamentEvent, Tournament } from '../tournaments/tournament.entity';
import { TournamentRegistration } from '../tournaments/draw.entity';
import { PlayerDto } from './player.dto';
import { Player } from './player.entity';

export interface PlayerTournamentHistoryRecord {
  registrationId: string;
  tournamentId: string;
  tournamentName: string;
  venue: string;
  startDate: string;
  endDate: string;
  eventId: string;
  eventName: string;
  eventAgeGroup: string;
  registrationStatus: 'Registered' | 'Withdrawn';
  paymentStatus: 'Pending' | 'Paid' | 'Waived' | 'Refunded';
  seed: number | null;
  registeredAt: Date | string;
  partnerName: string | null;
}

@Injectable()
export class PlayersService {
  constructor(
    @InjectRepository(Player) private readonly repo: Repository<Player>,
    @InjectRepository(TournamentRegistration) private readonly registrations: Repository<TournamentRegistration>,
  ) {}
  findAll() { return this.repo.find({ order: { name: 'ASC' } }); }
  async findOne(id: string) {
    const player = await this.repo.findOneBy({ id });
    if (!player) throw new NotFoundException('Player not found.');
    return player;
  }
  async tournamentHistory(id: string): Promise<PlayerTournamentHistoryRecord[]> {
    await this.findOne(id);
    return this.registrations.createQueryBuilder('registration')
      .innerJoin(Tournament, 'tournament', 'tournament.id = registration.tournamentId')
      .innerJoin(TournamentEvent, 'event', 'event.id = registration.eventId')
      .leftJoin(Player, 'registeredPlayer', 'registeredPlayer.id = registration.playerId')
      .leftJoin(Player, 'registeredPartner', 'registeredPartner.id = registration.partnerPlayerId')
      .select('registration.id', 'registrationId')
      .addSelect('registration.tournamentId', 'tournamentId')
      .addSelect('tournament.name', 'tournamentName')
      .addSelect('tournament.venue', 'venue')
      .addSelect('tournament.startDate', 'startDate')
      .addSelect('tournament.endDate', 'endDate')
      .addSelect('registration.eventId', 'eventId')
      .addSelect('event.name', 'eventName')
      .addSelect('event.ageGroup', 'eventAgeGroup')
      .addSelect('registration.status', 'registrationStatus')
      .addSelect('registration.paymentStatus', 'paymentStatus')
      .addSelect('registration.seed', 'seed')
      .addSelect('registration.registeredAt', 'registeredAt')
      .addSelect('CASE WHEN registration.playerId = :playerId THEN registeredPartner.name ELSE registeredPlayer.name END', 'partnerName')
      .where('(registration.playerId = :playerId OR registration.partnerPlayerId = :playerId)', { playerId: id })
      .orderBy('tournament.startDate', 'DESC')
      .addOrderBy('event.name', 'ASC')
      .getRawMany<PlayerTournamentHistoryRecord>();
  }
  create(dto: PlayerDto) { return this.repo.save(this.repo.create(dto)); }
  async update(id: string, dto: PlayerDto) {
    const player = await this.findOne(id);
    return this.repo.save(Object.assign(player, dto));
  }
  async remove(id: string) {
    const player = await this.findOne(id);
    try {
      await this.repo.remove(player);
      return { id, deleted: true };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const code = (error as QueryFailedError & { driverError?: { code?: string } }).driverError?.code;
        if (code === 'ER_ROW_IS_REFERENCED_2' || code === 'ER_ROW_IS_REFERENCED') {
          throw new ConflictException('This player is linked to tournament registrations or match records and cannot be deleted. Withdraw the player from events and preserve the match history.');
        }
      }
      throw error;
    }
  }
}
