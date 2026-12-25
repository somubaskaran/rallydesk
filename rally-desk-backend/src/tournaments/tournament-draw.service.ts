import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Player } from '../players/player.entity';
import { Tournament, TournamentEvent } from './tournament.entity';
import { MatchPointDto, MatchResultDto, MatchSetupDto, RegistrationDto } from './tournament.dto';
import { TournamentDraw, TournamentMatch, TournamentMatchPoint, TournamentRegistration } from './draw.entity';

@Injectable()
export class TournamentDrawService {
  constructor(
    @InjectRepository(Tournament) private readonly tournaments: Repository<Tournament>,
    @InjectRepository(TournamentEvent) private readonly events: Repository<TournamentEvent>,
    @InjectRepository(Player) private readonly players: Repository<Player>,
    @InjectRepository(TournamentRegistration) private readonly registrations: Repository<TournamentRegistration>,
    @InjectRepository(TournamentDraw) private readonly draws: Repository<TournamentDraw>,
    @InjectRepository(TournamentMatch) private readonly matches: Repository<TournamentMatch>,
    @InjectRepository(TournamentMatchPoint) private readonly points: Repository<TournamentMatchPoint>,
  ) {}

  private async eventFor(tournamentId: string, eventId: string): Promise<TournamentEvent> {
    const event: TournamentEvent | null = await this.events.createQueryBuilder('tournamentEvent')
      .leftJoinAndSelect('tournamentEvent.tournament', 'tournament')
      .where('tournamentEvent.id = :eventId', { eventId })
      .andWhere('tournament.id = :tournamentId', { tournamentId })
      .getOne();
    if (!event) throw new NotFoundException('Tournament event not found.');
    return event;
  }

  async listRegistrations(tournamentId: string, eventId: string, newestFirst = false) {
    await this.eventFor(tournamentId, eventId);
    const registrations = await this.registrations.createQueryBuilder('registration')
      .where('registration.tournamentId = :tournamentId', { tournamentId })
      .andWhere('registration.eventId = :eventId', { eventId })
      .andWhere('registration.status = :status', { status: 'Registered' })
      .orderBy(newestFirst ? 'registration.registeredAt' : 'registration.seed', newestFirst ? 'DESC' : 'ASC')
      .addOrderBy(newestFirst ? 'registration.id' : 'registration.registeredAt', newestFirst ? 'DESC' : 'ASC')
      .getMany();
    if (!newestFirst) registrations.sort((a, b) => (a.seed ?? Number.MAX_SAFE_INTEGER) - (b.seed ?? Number.MAX_SAFE_INTEGER) || a.registeredAt.getTime() - b.registeredAt.getTime());
    const playerIds = [...new Set(registrations.flatMap((registration) => [registration.playerId, registration.partnerPlayerId].filter((id): id is string => !!id)))];
    const players = playerIds.length ? await this.players.findBy(playerIds.map((id) => ({ id }))) : [];
    return registrations.map((registration) => ({ ...registration, player: players.find((p) => p.id === registration.playerId) ?? null, partner: players.find((p) => p.id === registration.partnerPlayerId) ?? null }));
  }

  async registerPlayer(tournamentId: string, eventId: string, dto: RegistrationDto) {
    const event = await this.eventFor(tournamentId, eventId);
    const tournament = event.tournament;
    const draw = await this.draws.findOneBy({ tournamentId, eventId });
    if (draw) await this.ensureFirstRoundCanChange(draw.id);
    else {
      if (tournament.status !== 'open') throw new ConflictException('This tournament is not open for registration.');
      if (tournament.registrationDeadline < new Date().toISOString().slice(0, 10)) throw new ConflictException('Registration for this tournament has closed.');
    }
    const isDoubles = /doubles/i.test(event.name);
    if (isDoubles && !dto.partnerPlayerId) throw new BadRequestException('Select two players for a doubles entry.');
    if (!isDoubles && dto.partnerPlayerId) throw new BadRequestException('Singles events accept one player per entry.');
    if (dto.partnerPlayerId === dto.playerId) throw new BadRequestException('Choose two different players for a doubles team.');
    const playerIds = [dto.playerId, dto.partnerPlayerId].filter((id): id is string => !!id);
    const foundPlayers = await this.players.findBy(playerIds.map((id) => ({ id })));
    if (foundPlayers.length !== playerIds.length) throw new NotFoundException('One or more selected players were not found.');
    const existing = await this.registrations.findOneBy({ tournamentId, eventId, playerId: dto.playerId });
    if (existing?.status === 'Registered') throw new ConflictException('This player is already registered for this event.');
    const activeRegistrations = await this.registrations.find({ where: { tournamentId, eventId, status: 'Registered' } });
    const participantIds = new Set(activeRegistrations.filter((registration) => registration.id !== existing?.id).flatMap((registration) => [registration.playerId, registration.partnerPlayerId].filter((id): id is string => !!id)));
    if (playerIds.some((id) => participantIds.has(id))) throw new ConflictException('A selected player is already registered in this event, either alone or in another team.');
    if (dto.seed && await this.registrations.findOneBy({ tournamentId, eventId, seed: dto.seed, status: 'Registered' })) {
      throw new ConflictException('That seed is already assigned to another player in this event.');
    }
    const count = await this.registrations.countBy({ tournamentId, eventId, status: 'Registered' });
    if (count >= event.maxEntries) throw new ConflictException('This event has reached its entry limit.');
    if (existing) {
      existing.status = 'Registered';
      existing.seed = dto.seed ?? null;
      existing.partnerPlayerId = dto.partnerPlayerId ?? null;
      existing.registeredAt = new Date();
      return this.registrations.save(existing);
    }
    return this.registrations.save(this.registrations.create({ tournamentId, eventId, playerId: dto.playerId, partnerPlayerId: dto.partnerPlayerId ?? null, seed: dto.seed ?? null, status: 'Registered', paymentStatus: 'Pending', registeredAt: new Date() }));
  }

  async withdrawPlayer(tournamentId: string, eventId: string, playerId: string) {
    await this.eventFor(tournamentId, eventId);
    const draw = await this.draws.findOneBy({ tournamentId, eventId });
    if (draw) throw new ConflictException('Players cannot be withdrawn after draw generation. Use the draw swap controls before round one starts.');
    const registration = await this.registrations.findOneBy({ tournamentId, eventId, playerId, status: 'Registered' });
    if (!registration) throw new NotFoundException('Registration not found.');
    registration.status = 'Withdrawn';
    return this.registrations.save(registration);
  }

  async updateRegistrationPayment(tournamentId: string, eventId: string, registrationId: string, paymentStatus: TournamentRegistration['paymentStatus']) {
    await this.eventFor(tournamentId, eventId);
    const registration = await this.registrations.findOneBy({ id: registrationId, tournamentId, eventId, status: 'Registered' });
    if (!registration) throw new NotFoundException('Active tournament registration not found.');
    registration.paymentStatus = paymentStatus;
    return this.registrations.save(registration);
  }

  async getDraw(tournamentId: string, eventId: string) {
    await this.eventFor(tournamentId, eventId);
    const draw = await this.draws.findOneBy({ tournamentId, eventId });
    if (!draw) throw new NotFoundException('No draw exists for this event yet.');
    const matches = await this.matches.find({ where: { drawId: draw.id }, order: { roundNumber: 'ASC', matchNumber: 'ASC' } });
    const ids = [...new Set(matches.flatMap((m) => [m.player1Id, m.player1PartnerId, m.player2Id, m.player2PartnerId, m.winnerId]).filter((id): id is string => !!id))];
    const players = ids.length ? await this.players.findBy(ids.map((id) => ({ id }))) : [];
    const firstRound = matches.filter((match) => match.roundNumber === 1);
    const editableMatches = draw.format === 'RoundRobin' ? matches : firstRound;
    let canEditRoundOne = !editableMatches.some((match) => ['Complete', 'Walkover', 'Retired'].includes(match.status));
    if (canEditRoundOne) {
      for (const match of editableMatches) {
        if (await this.points.countBy({ matchId: match.id })) { canEditRoundOne = false; break; }
      }
    }
    const standings = draw.format === 'RoundRobin' ? await this.roundRobinStandings(matches, players) : [];
    return { ...draw, canEditRoundOne, standings, matches: matches.map((match) => ({ ...match, player1: players.find((p) => p.id === match.player1Id) ?? null, player1Partner: players.find((p) => p.id === match.player1PartnerId) ?? null, player2: players.find((p) => p.id === match.player2Id) ?? null, player2Partner: players.find((p) => p.id === match.player2PartnerId) ?? null, winner: players.find((p) => p.id === match.winnerId) ?? null })) };
  }

  async generateDraw(tournamentId: string, eventId: string) {
    const event = await this.eventFor(tournamentId, eventId);
    const registrations = await this.listRegistrations(tournamentId, eventId);
    if (registrations.length < 2) throw new BadRequestException('Register at least two players before generating a draw.');
    const existing = await this.draws.findOneBy({ tournamentId, eventId });
    if (existing) {
      await this.ensureFirstRoundCanChange(existing.id);
      await this.matches.delete({ drawId: existing.id });
      existing.status = 'Active';
      await this.draws.save(existing);
    }

    const draw = existing ?? await this.draws.save(this.draws.create({ tournamentId, eventId, format: event.format ?? 'Knockout', status: 'Active' }));
    if (event.format === 'RoundRobin') {
      const entrants: (string | null)[] = registrations.map((registration) => registration.playerId);
      if (entrants.length % 2) entrants.push(null);
      const size = entrants.length;
      const circle = [...entrants];
      const fixtures: TournamentMatch[] = [];
      for (let round = 1; round < size; round++) {
        let matchNumber = 0;
        for (let i = 0; i < size / 2; i++) {
          const player1Id = circle[i];
          const player2Id = circle[size - 1 - i];
          if (!player1Id || !player2Id) continue;
          const registration1 = registrations.find((registration) => registration.playerId === player1Id);
          const registration2 = registrations.find((registration) => registration.playerId === player2Id);
          fixtures.push(this.matches.create({ drawId: draw.id, roundNumber: round, matchNumber: ++matchNumber, player1Id, player1PartnerId: registration1?.partnerPlayerId ?? null, player2Id, player2PartnerId: registration2?.partnerPlayerId ?? null, winnerId: null, score: null, status: 'Ready', court: null, scheduledAt: null }));
        }
        circle.splice(1, 0, circle.pop()!);
      }
      await this.matches.save(fixtures);
      await this.draws.save(draw);
      return this.getDraw(tournamentId, eventId);
    }

    const seeded = [...registrations].sort((a, b) => (a.seed ?? Number.MAX_SAFE_INTEGER) - (b.seed ?? Number.MAX_SAFE_INTEGER) || a.registeredAt.getTime() - b.registeredAt.getTime());
    let size = 2;
    while (size < seeded.length) size *= 2;
    const positions = this.seedPositions(size);
    const slots: (string | null)[] = Array(size).fill(null);
    seeded.forEach((registration, i) => { slots[positions[i] - 1] = registration.playerId; });

    const all: TournamentMatch[] = [];
    let roundSize = size / 2;
    const rounds = Math.log2(size);
    for (let round = 1; round <= rounds; round++) {
      for (let matchNumber = 1; matchNumber <= roundSize; matchNumber++) {
        const match = this.matches.create({
          drawId: draw.id,
          roundNumber: round,
          matchNumber,
          player1Id: round === 1 ? slots[(matchNumber - 1) * 2] : null,
          player1PartnerId: round === 1 ? registrations.find((registration) => registration.playerId === slots[(matchNumber - 1) * 2])?.partnerPlayerId ?? null : null,
          player2Id: round === 1 ? slots[(matchNumber - 1) * 2 + 1] : null,
          player2PartnerId: round === 1 ? registrations.find((registration) => registration.playerId === slots[(matchNumber - 1) * 2 + 1])?.partnerPlayerId ?? null : null,
          winnerId: null,
          score: null,
          status: 'Waiting',
          court: null,
          scheduledAt: null,
        });
        if (round === 1) {
          if (match.player1Id && match.player2Id) match.status = 'Ready';
          else if (match.player1Id || match.player2Id) {
            match.winnerId = match.player1Id ?? match.player2Id;
            match.status = 'Bye';
          }
        }
        all.push(match);
      }
      roundSize /= 2;
    }
    for (const match of all.filter((m) => m.roundNumber === 1 && m.status === 'Bye')) this.advance(match, all);
    await this.matches.save(all);
    const lastRound = Math.log2(size);
    if (all.filter((m) => m.roundNumber === lastRound)[0]?.status === 'Walkover') draw.status = 'Complete';
    await this.draws.save(draw);
    return this.getDraw(tournamentId, eventId);
  }

  async swapPlayers(tournamentId: string, eventId: string, firstPlayerId: string, secondPlayerId: string) {
    if (firstPlayerId === secondPlayerId) throw new BadRequestException('Choose two different players to swap.');
    const event = await this.eventFor(tournamentId, eventId);
    const draw = await this.draws.findOneBy({ tournamentId, eventId });
    if (!draw) throw new NotFoundException('Generate the event draw first.');
    if (draw.format !== 'Knockout') throw new BadRequestException('Player swaps are available only for knockout draws.');
    await this.ensureFirstRoundCanChange(draw.id);
    const matches = await this.matches.find({ where: { drawId: draw.id }, order: { roundNumber: 'ASC', matchNumber: 'ASC' } });
    const firstRound = matches.filter((match) => match.roundNumber === 1);
    const locate = (playerId: string) => firstRound.find((match) => match.player1Id === playerId || match.player2Id === playerId);
    const firstMatch = locate(firstPlayerId);
    const secondMatch = locate(secondPlayerId);
    if (!firstMatch || !secondMatch) throw new BadRequestException('Both players must be present in this event draw.');
    const firstSide: 'player1Id' | 'player2Id' = firstMatch.player1Id === firstPlayerId ? 'player1Id' : 'player2Id';
    const secondSide: 'player1Id' | 'player2Id' = secondMatch.player1Id === secondPlayerId ? 'player1Id' : 'player2Id';
    firstMatch[firstSide] = secondPlayerId;
    secondMatch[secondSide] = firstPlayerId;
    const firstPartnerField = firstSide === 'player1Id' ? 'player1PartnerId' : 'player2PartnerId';
    const secondPartnerField = secondSide === 'player1Id' ? 'player1PartnerId' : 'player2PartnerId';
    const firstPartner = firstMatch[firstPartnerField];
    firstMatch[firstPartnerField] = secondMatch[secondPartnerField];
    secondMatch[secondPartnerField] = firstPartner;

    // Reset round one's automatic byes and downstream placeholders from the updated slots.
    for (const match of matches.filter((row) => row.roundNumber > 1)) {
      match.player1Id = null; match.player1PartnerId = null; match.player2Id = null; match.player2PartnerId = null; match.winnerId = null; match.score = null; match.status = 'Waiting';
    }
    for (const match of firstRound) {
      match.winnerId = null; match.score = null;
      if (match.player1Id && match.player2Id) match.status = 'Ready';
      else if (match.player1Id || match.player2Id) { match.winnerId = match.player1Id ?? match.player2Id; match.status = 'Bye'; }
      else match.status = 'Waiting';
    }
    for (const match of firstRound.filter((row) => row.status === 'Bye')) this.advance(match, matches);

    // Keep manual swaps stable if the admin adds another player and the draw is rebuilt.
    const registrationRows = await this.registrations.findBy({ tournamentId, eventId, status: 'Registered' });
    const bracketSize = firstRound.length * 2;
    const positions = this.seedPositions(bracketSize);
    const seedOrder = new Map(positions.map((position, index) => [position, index + 1]));
    const registrationByPlayer = new Map(registrationRows.map((registration) => [registration.playerId, registration]));
    for (const match of firstRound) {
      const slot1 = (match.matchNumber - 1) * 2 + 1;
      const slot2 = slot1 + 1;
      if (match.player1Id && registrationByPlayer.has(match.player1Id)) registrationByPlayer.get(match.player1Id)!.seed = seedOrder.get(slot1) ?? null;
      if (match.player2Id && registrationByPlayer.has(match.player2Id)) registrationByPlayer.get(match.player2Id)!.seed = seedOrder.get(slot2) ?? null;
    }
    await this.registrations.save(registrationRows);
    await this.matches.save(matches);
    draw.status = 'Active';
    await this.draws.save(draw);
    return this.getDraw(event.tournament.id, eventId);
  }

  private async ensureFirstRoundCanChange(drawId: string) {
    const draw = await this.draws.findOneBy({ id: drawId });
    const scope = draw?.format === 'RoundRobin'
      ? await this.matches.findBy({ drawId })
      : await this.matches.find({ where: { drawId, roundNumber: 1 } });
    if (scope.some((match) => ['Complete', 'Walkover', 'Retired'].includes(match.status))) {
      throw new ConflictException('The event has a match result already; draw changes are locked.');
    }
    for (const match of scope) {
      if (await this.points.countBy({ matchId: match.id })) {
        throw new ConflictException('Match scoring has started; draw changes are locked.');
      }
    }
  }

  async recordResult(tournamentId: string, eventId: string, matchId: string, dto: MatchResultDto) {
    const draw = await this.draws.findOneBy({ tournamentId, eventId });
    if (!draw) throw new NotFoundException('Generate the event draw first.');
    const match = await this.matches.findOneBy({ id: matchId, drawId: draw.id });
    if (!match) throw new NotFoundException('Match not found in this event draw.');
    if (dto.status === 'Complete') throw new BadRequestException('Record the match point by point in the scoring console to complete it.');
    if (dto.status === 'Walkover' && match.status !== 'Ready') throw new ConflictException('A walkover can only be recorded before the match starts.');
    if (dto.status === 'Retired' && match.status !== 'InProgress') throw new ConflictException('Start the match before recording a retirement.');
    if (dto.winnerId !== match.player1Id && dto.winnerId !== match.player2Id) throw new BadRequestException('The winner must be one of the players in this match.');
    const rows = await this.matches.findBy({ drawId: draw.id });
    const current = rows.find((row) => row.id === match.id);
    if (!current) throw new NotFoundException('Match not found in this event draw.');
    current.winnerId = dto.winnerId;
    current.score = dto.score?.trim() || null;
    current.status = dto.status;
    if (draw.format === 'Knockout') this.advance(current, rows);
    await this.matches.save(rows);
    if (draw.format === 'RoundRobin') {
      if (rows.length > 0 && rows.every((row) => ['Complete', 'Walkover', 'Retired'].includes(row.status))) draw.status = 'Complete';
    } else {
      const highestRound = Math.max(...rows.map((m) => m.roundNumber));
      const finalMatch = rows.find((m) => m.roundNumber === highestRound);
      if (finalMatch?.winnerId) draw.status = 'Complete';
    }
    await this.draws.save(draw);
    return this.getDraw(tournamentId, eventId);
  }

  async configureMatch(tournamentId: string, eventId: string, matchId: string, dto: MatchSetupDto) {
    const { match } = await this.matchFor(tournamentId, eventId, matchId);
    if (match.status !== 'Ready') throw new ConflictException('Match setup can only be changed before the match starts.');
    if (await this.points.countBy({ matchId })) throw new ConflictException('Match setup cannot change after scoring has started.');
    match.bestOf = dto.bestOf;
    match.pointsToWin = dto.pointsToWin;
    match.assignedOfficialName = dto.assignedOfficialName.trim();
    match.setupConfirmed = true;
    await this.matches.save(match);
    return this.getScoring(tournamentId, eventId, matchId);
  }

  async startMatch(tournamentId: string, eventId: string, matchId: string) {
    const { match } = await this.matchFor(tournamentId, eventId, matchId);
    if (match.status !== 'Ready') throw new ConflictException('Only a ready match can be started.');
    if (!match.setupConfirmed || !match.assignedOfficialName?.trim()) throw new ConflictException('The Admin or Organizer must confirm match format and assign an official before start.');
    match.status = 'InProgress';
    match.startedAt = new Date();
    await this.matches.save(match);
    return this.getScoring(tournamentId, eventId, matchId);
  }

  async getScoring(tournamentId: string, eventId: string, matchId: string) {
    const { draw, match } = await this.matchFor(tournamentId, eventId, matchId);
    const points = await this.points.find({ where: { matchId }, order: { gameNumber: 'ASC', rallyNumber: 'ASC' } });
    const playerIds = [...new Set([match.player1Id, match.player1PartnerId, match.player2Id, match.player2PartnerId, ...points.map((p) => p.pointWinnerId)].filter((id): id is string => !!id))];
    const players = playerIds.length ? await this.players.findBy(playerIds.map((id) => ({ id }))) : [];
    const games = points.filter((point) => point.gameWinnerId).map((point) => ({ gameNumber: point.gameNumber, player1Score: point.player1Score, player2Score: point.player2Score, winnerId: point.gameWinnerId }));
    const currentGameNumber = match.status === 'Complete' ? (points.at(-1)?.gameNumber ?? 1) : games.length + 1;
    const currentGamePoints = points.filter((point) => point.gameNumber === currentGameNumber);
    const last = currentGamePoints.at(-1);
    const gamesPlayer1 = games.filter((game) => game.winnerId === match.player1Id).length;
    const gamesPlayer2 = games.filter((game) => game.winnerId === match.player2Id).length;
    return {
      drawId: draw.id,
      match: { ...match, player1: players.find((player) => player.id === match.player1Id) ?? null, player1Partner: players.find((player) => player.id === match.player1PartnerId) ?? null, player2: players.find((player) => player.id === match.player2Id) ?? null, player2Partner: players.find((player) => player.id === match.player2PartnerId) ?? null, winner: players.find((player) => player.id === match.winnerId) ?? null },
      currentGameNumber,
      player1Score: last?.player1Score ?? 0,
      player2Score: last?.player2Score ?? 0,
      gamesPlayer1,
      gamesPlayer2,
      games,
      points: points.map((point) => ({ ...point, pointWinner: players.find((player) => player.id === point.pointWinnerId) ?? null })),
    };
  }

  async recordPoint(tournamentId: string, eventId: string, matchId: string, dto: MatchPointDto) {
    const { draw, match } = await this.matchFor(tournamentId, eventId, matchId);
    if (match.status !== 'InProgress') throw new ConflictException('The assigned official must start the configured match before entering points.');
    if (dto.pointWinnerId !== match.player1Id && dto.pointWinnerId !== match.player2Id) throw new BadRequestException('The point winner must be a player in this match.');
    const previous = await this.points.find({ where: { matchId }, order: { gameNumber: 'ASC', rallyNumber: 'ASC' } });
    const completedGames = previous.filter((point) => point.gameWinnerId).length;
    const gameNumber = completedGames + 1;
    if (gameNumber > match.bestOf) throw new ConflictException('This match has reached its configured number of games.');
    const currentGame = previous.filter((point) => point.gameNumber === gameNumber);
    const prior = currentGame.at(-1);
    const player1Score = (prior?.player1Score ?? 0) + (dto.pointWinnerId === match.player1Id ? 1 : 0);
    const player2Score = (prior?.player2Score ?? 0) + (dto.pointWinnerId === match.player2Id ? 1 : 0);
    const high = Math.max(player1Score, player2Score);
    const lead = Math.abs(player1Score - player2Score);
    const gameWinnerId = high >= 30 || (high >= match.pointsToWin && lead >= 2)
      ? (player1Score > player2Score ? match.player1Id : match.player2Id)
      : null;
    const point = await this.points.save(this.points.create({
      matchId, gameNumber, rallyNumber: currentGame.length + 1, pointWinnerId: dto.pointWinnerId,
      player1Score, player2Score, gameWinnerId,
    }));
    const allPoints = [...previous, point];
    const gameWinners = allPoints.filter((row) => row.gameWinnerId);
    const gamesPlayer1 = gameWinners.filter((row) => row.gameWinnerId === match.player1Id).length;
    const gamesPlayer2 = gameWinners.filter((row) => row.gameWinnerId === match.player2Id).length;
    const rows = await this.matches.findBy({ drawId: draw.id });
    const current = rows.find((row) => row.id === matchId);
    if (!current) throw new NotFoundException('Match not found in this event draw.');
    current.score = this.scoreSummary(allPoints);
    const gamesToWin = Math.ceil(match.bestOf / 2);
    if (gamesPlayer1 === gamesToWin || gamesPlayer2 === gamesToWin) {
      current.status = 'Complete';
      current.winnerId = gamesPlayer1 === gamesToWin ? current.player1Id : current.player2Id;
      if (draw.format === 'Knockout') {
        this.advance(current, rows);
        const finalRound = Math.max(...rows.map((row) => row.roundNumber));
        if (current.roundNumber === finalRound) draw.status = 'Complete';
      } else if (rows.every((row) => row.id === current.id ? current.status === 'Complete' : ['Complete', 'Walkover', 'Retired'].includes(row.status))) {
        draw.status = 'Complete';
      }
    }
    await this.matches.save(rows);
    await this.draws.save(draw);
    return this.getScoring(tournamentId, eventId, matchId);
  }

  async undoLastPoint(tournamentId: string, eventId: string, matchId: string) {
    const { draw, match } = await this.matchFor(tournamentId, eventId, matchId);
    const allPoints = await this.points.find({ where: { matchId }, order: { gameNumber: 'ASC', rallyNumber: 'ASC' } });
    const last = allPoints.at(-1);
    if (!last) throw new ConflictException('There is no point to undo.');
    const rows = await this.matches.findBy({ drawId: draw.id });
    const current = rows.find((row) => row.id === matchId);
    if (!current) throw new NotFoundException('Match not found in this event draw.');
    if (current.status === 'Complete') {
      const next = rows.find((row) => row.roundNumber === current.roundNumber + 1 && row.matchNumber === Math.ceil(current.matchNumber / 2));
      if (next) {
        if (next.winnerId || next.status === 'Complete' || await this.points.countBy({ matchId: next.id })) {
          throw new ConflictException('Cannot undo this match after the next match has started or finished.');
        }
        if (current.matchNumber % 2 === 1) { next.player1Id = null; next.player1PartnerId = null; }
        else { next.player2Id = null; next.player2PartnerId = null; }
        next.status = 'Waiting';
      }
      current.status = 'InProgress';
      current.winnerId = null;
      draw.status = 'Active';
    }
    await this.points.delete({ id: last.id });
    const remaining = allPoints.slice(0, -1);
    current.score = this.scoreSummary(remaining);
    await this.matches.save(rows);
    await this.draws.save(draw);
    return this.getScoring(tournamentId, eventId, matchId);
  }

  private async matchFor(tournamentId: string, eventId: string, matchId: string) {
    await this.eventFor(tournamentId, eventId);
    const draw = await this.draws.findOneBy({ tournamentId, eventId });
    if (!draw) throw new NotFoundException('Generate the event draw first.');
    const match = await this.matches.findOneBy({ id: matchId, drawId: draw.id });
    if (!match) throw new NotFoundException('Match not found in this event draw.');
    return { draw, match };
  }

  private async roundRobinStandings(matches: TournamentMatch[], players: Player[]) {
    const table = new Map<string, { player: Player; teamName: string; played: number; wins: number; losses: number; gamesFor: number; gamesAgainst: number; pointsFor: number; pointsAgainst: number }>();
    const playerById = new Map(players.map((player) => [player.id, player]));
    for (const match of matches) {
      for (const [playerId, partnerId] of [[match.player1Id, match.player1PartnerId], [match.player2Id, match.player2PartnerId]]) {
        if (!playerId || table.has(playerId)) continue;
        const player = playerById.get(playerId);
        if (!player) continue;
        const partner = partnerId ? playerById.get(partnerId) : undefined;
        table.set(playerId, { player, teamName: partner ? `${player.name} / ${partner.name}` : player.name, played: 0, wins: 0, losses: 0, gamesFor: 0, gamesAgainst: 0, pointsFor: 0, pointsAgainst: 0 });
      }
    }
    const decided = matches.filter((match) => match.winnerId && ['Complete', 'Walkover', 'Retired'].includes(match.status));
    for (const match of decided) {
      const first = match.player1Id ? table.get(match.player1Id) : undefined;
      const second = match.player2Id ? table.get(match.player2Id) : undefined;
      if (!first || !second) continue;
      first.played++; second.played++;
      if (match.winnerId === first.player.id) { first.wins++; second.losses++; }
      else { second.wins++; first.losses++; }
      const points = await this.points.find({ where: { matchId: match.id }, order: { gameNumber: 'ASC', rallyNumber: 'ASC' } });
      const finalByGame = new Map<number, TournamentMatchPoint>();
      for (const point of points) finalByGame.set(point.gameNumber, point);
      for (const point of finalByGame.values()) {
        first.pointsFor += point.player1Score; first.pointsAgainst += point.player2Score;
        second.pointsFor += point.player2Score; second.pointsAgainst += point.player1Score;
      }
      const firstGames = [...finalByGame.values()].filter((point) => point.gameWinnerId === first.player.id).length;
      const secondGames = [...finalByGame.values()].filter((point) => point.gameWinnerId === second.player.id).length;
      first.gamesFor += firstGames;
      second.gamesFor += secondGames;
      first.gamesAgainst += secondGames;
      second.gamesAgainst += firstGames;
    }
    return [...table.values()].sort((a, b) => b.wins - a.wins || (b.gamesFor - b.gamesAgainst) - (a.gamesFor - a.gamesAgainst) || (b.pointsFor - b.pointsAgainst) - (a.pointsFor - a.pointsAgainst) || a.player.name.localeCompare(b.player.name));
  }

  private scoreSummary(points: TournamentMatchPoint[]) {
    const games = new Map<number, TournamentMatchPoint>();
    for (const point of points) games.set(point.gameNumber, point);
    return [...games.entries()].sort(([a], [b]) => a - b).map(([, point]) => `${point.player1Score}-${point.player2Score}`).join(', ');
  }

  private advance(match: TournamentMatch, all: TournamentMatch[]) {
    if (!match.winnerId) return;
    const next = all.find((m) => m.roundNumber === match.roundNumber + 1 && m.matchNumber === Math.ceil(match.matchNumber / 2));
    if (!next) return;
    const winnerPartnerId = match.winnerId === match.player1Id ? match.player1PartnerId : match.player2PartnerId;
    if (match.matchNumber % 2 === 1) { next.player1Id = match.winnerId; next.player1PartnerId = winnerPartnerId; }
    else { next.player2Id = match.winnerId; next.player2PartnerId = winnerPartnerId; }
    next.status = next.player1Id && next.player2Id ? 'Ready' : 'Waiting';
  }

  private seedPositions(size: number): number[] {
    let positions = [1, 2];
    for (let bracket = 4; bracket <= size; bracket *= 2) positions = positions.flatMap((seed) => [seed, bracket + 1 - seed]);
    return positions;
  }
}
