import { randomUUID } from 'node:crypto';
import { BeforeInsert, Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryColumn } from 'typeorm';

@Entity()
export class Tournament {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column() name: string;
  @Column() venue: string;
  @Column({ type: 'date' }) startDate: string;
  @Column({ type: 'date' }) endDate: string;
  @Column({ type: 'date' }) registrationDeadline: string;
  @Column({ type: 'varchar', default: 'draft' }) status: 'draft' | 'open';
  @OneToMany(() => TournamentEvent, (e) => e.tournament, { cascade: true, eager: true }) events: TournamentEvent[];
  @CreateDateColumn() createdAt: Date;
  @BeforeInsert() setId() {
    this.id ??= randomUUID();
    this.createdAt ??= new Date();
  }
}

@Entity()
export class TournamentEvent {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column() name: string;
  @Column() ageGroup: string;
  @Column({ type: 'varchar', length: 20, default: 'Knockout' }) format: 'Knockout' | 'RoundRobin';
  @Column({ type: 'int' }) entryFee: number;
  @Column({ type: 'int' }) maxEntries: number;
  @ManyToOne(() => Tournament, (t) => t.events, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  tournament: Tournament;
  @BeforeInsert() setId() { this.id ??= randomUUID(); }
}
