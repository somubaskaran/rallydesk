import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { PlayerDto } from './player.dto';
import { Player } from './player.entity';

@Injectable()
export class PlayersService {
  constructor(@InjectRepository(Player) private readonly repo: Repository<Player>) {}
  findAll() { return this.repo.find({ order: { name: 'ASC' } }); }
  async findOne(id: string) {
    const player = await this.repo.findOneBy({ id });
    if (!player) throw new NotFoundException('Player not found.');
    return player;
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
