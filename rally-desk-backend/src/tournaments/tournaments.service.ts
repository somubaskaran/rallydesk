import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TournamentDto } from './tournament.dto';
import { Tournament } from './tournament.entity';
import { TournamentDraw } from './draw.entity';

@Injectable()
export class TournamentsService {
  constructor(
    @InjectRepository(Tournament) private readonly repo: Repository<Tournament>,
    @InjectRepository(TournamentDraw) private readonly draws: Repository<TournamentDraw>,
  ) {}

  findAll() {
    return this.repo.createQueryBuilder('tournament')
      .orderBy('tournament.createdAt', 'DESC')
      .addOrderBy('tournament.id', 'DESC')
      .getMany();
  }

  async findOne(id: string) {
    const t = await this.repo.findOneBy({ id });
    if (!t) throw new NotFoundException('Tournament not found.');
    return t;
  }

  async create(dto: TournamentDto) {
    this.checkDates(dto);
    const saved = await this.repo.save(this.repo.create(dto));
    return this.findOne(saved.id);
  }

  async update(id: string, dto: TournamentDto) {
    const current = await this.findOne(id);
    for (const event of dto.events) {
      if (!event.id) continue;
      const currentEvent = current.events.find((row) => row.id === event.id);
      if (!currentEvent) continue;
      const draw = await this.draws.findOneBy({ tournamentId: id, eventId: event.id });
      if (draw && (event.format ?? currentEvent.format) !== draw.format) {
        throw new ConflictException('An event format cannot be changed after its draw has been generated.');
      }
    }
    this.checkDates(dto);
    await this.repo.save(this.repo.create({ ...dto, id }));
    return this.findOne(id);
  }

  private checkDates(d: TournamentDto) {
    const errors: string[] = [];
    if (d.endDate < d.startDate) errors.push('The end date cannot be before the start date.');
    if (d.registrationDeadline >= d.startDate) errors.push('The registration deadline must be before the start date.');
    if (errors.length) throw new BadRequestException(errors);
  }
}
