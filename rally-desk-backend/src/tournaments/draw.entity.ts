import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, Index, PrimaryColumn, Unique } from 'typeorm';

@Entity('tournament_registrations')
@Unique('uq_registration_event_player', ['eventId', 'playerId'])
@Index('idx_registration_tournament_event', ['tournamentId', 'eventId'])
export class TournamentRegistration {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) tournamentId: string;
  @Column({ type: 'char', length: 36 }) eventId: string;
  @Column({ type: 'char', length: 36 }) playerId: string;
  @Column({ type: 'int', nullable: true }) seed: number | null;
  @Column({ length: 20, default: 'Registered' }) status: 'Registered' | 'Withdrawn';
  @CreateDateColumn() registeredAt: Date;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
}

@Entity('tournament_draws')
@Unique('uq_tournament_draw_event', ['eventId'])
export class TournamentDraw {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) tournamentId: string;
  @Column({ type: 'char', length: 36 }) eventId: string;
  @Column({ length: 20, default: 'Knockout' }) format: 'Knockout' | 'RoundRobin';
  @Column({ length: 20, default: 'Active' }) status: 'Active' | 'Complete';
  @CreateDateColumn() generatedAt: Date;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
}

@Entity('tournament_matches')
@Index('idx_draw_match_round', ['drawId', 'roundNumber', 'matchNumber'], { unique: true })
export class TournamentMatch {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) drawId: string;
  @Column({ type: 'int' }) roundNumber: number;
  @Column({ type: 'int' }) matchNumber: number;
  @Column({ type: 'char', length: 36, nullable: true }) player1Id: string | null;
  @Column({ type: 'char', length: 36, nullable: true }) player2Id: string | null;
  @Column({ type: 'char', length: 36, nullable: true }) winnerId: string | null;
  @Column({ type: 'text', nullable: true }) score: string | null;
  @Column({ length: 20, default: 'Waiting' }) status: 'Waiting' | 'Ready' | 'Bye' | 'Complete' | 'Walkover' | 'Retired';
  @Column({ type: 'varchar', length: 60, nullable: true }) court: string | null;
  @Column({ type: 'datetime', nullable: true }) scheduledAt: Date | null;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
}

@Entity('tournament_match_points')
@Index('idx_match_point_order', ['matchId', 'gameNumber', 'rallyNumber'], { unique: true })
export class TournamentMatchPoint {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) matchId: string;
  @Column({ type: 'int' }) gameNumber: number;
  @Column({ type: 'int' }) rallyNumber: number;
  @Column({ type: 'char', length: 36 }) pointWinnerId: string;
  @Column({ type: 'int' }) player1Score: number;
  @Column({ type: 'int' }) player2Score: number;
  @Column({ type: 'char', length: 36, nullable: true }) gameWinnerId: string | null;
  @CreateDateColumn() recordedAt: Date;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
}
