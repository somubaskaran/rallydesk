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
  @Column({ type: 'char', length: 36, nullable: true }) partnerPlayerId: string | null;
  @Column({ type: 'int', nullable: true }) seed: number | null;
  @Column({ length: 20, default: 'Registered' }) status: 'Registered' | 'Withdrawn';
  @Column({ length: 20, default: 'Pending' }) paymentStatus: 'Pending' | 'Paid' | 'Waived' | 'Refunded';
  @CreateDateColumn() registeredAt: Date;
  @BeforeInsert() setInsertDefaults() {
    this.id ??= randomUUID();
    this.registeredAt ??= new Date();
  }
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
  @BeforeInsert() setInsertDefaults() {
    this.id ??= randomUUID();
    this.generatedAt ??= new Date();
  }
}

@Entity('tournament_matches')
@Index('idx_draw_match_round', ['drawId', 'roundNumber', 'matchNumber'], { unique: true })
export class TournamentMatch {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ type: 'char', length: 36 }) drawId: string;
  @Column({ type: 'int' }) roundNumber: number;
  @Column({ type: 'int' }) matchNumber: number;
  @Column({ type: 'char', length: 36, nullable: true }) player1Id: string | null;
  @Column({ type: 'char', length: 36, nullable: true }) player1PartnerId: string | null;
  @Column({ type: 'char', length: 36, nullable: true }) player2Id: string | null;
  @Column({ type: 'char', length: 36, nullable: true }) player2PartnerId: string | null;
  @Column({ type: 'char', length: 36, nullable: true }) winnerId: string | null;
  @Column({ type: 'text', nullable: true }) score: string | null;
  @Column({ length: 20, default: 'Waiting' }) status: 'Waiting' | 'Ready' | 'InProgress' | 'Bye' | 'Complete' | 'Walkover' | 'Retired';
  @Column({ type: 'int', default: 3 }) bestOf: 1 | 3 | 5;
  @Column({ type: 'int', default: 21 }) pointsToWin: 15 | 21 | 30;
  @Column({ type: 'varchar', length: 120, nullable: true }) assignedOfficialName: string | null;
  @Column({ type: 'boolean', default: false }) setupConfirmed: boolean;
  @Column({ type: 'datetime', nullable: true }) startedAt: Date | null;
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
  @BeforeInsert() setInsertDefaults() {
    this.id ??= randomUUID();
    this.recordedAt ??= new Date();
  }
}
