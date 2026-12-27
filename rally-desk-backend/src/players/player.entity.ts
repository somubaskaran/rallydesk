import { randomUUID } from 'node:crypto';
import { BeforeInsert, BeforeUpdate, Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('players')
export class Player {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 120 }) name: string;
  @Column({ length: 120, default: '' }) club: string;
  @Column({ length: 254, default: '' }) email: string;
  @Column({ length: 30, default: '' }) phone: string;
  @Column({ length: 60, default: "Men's singles" }) category: string;
  @Column({ length: 30, default: 'Open' }) ageGroup: string;
  @Column({ length: 30, default: 'Intermediate' }) skillLevel: string;
  @Column({ length: 10, default: 'Right' }) playingHand: string;
  @Column({ length: 20, default: 'Active' }) membership: string;
  @Column({ length: 120, default: '' }) coach: string;
  @Column({ type: 'date', nullable: true }) membershipExpiresAt: string | null;
  @Column({ type: 'longtext', nullable: true, select: false }) profilePhoto: string | null;
  @CreateDateColumn() createdAt: Date;
  @UpdateDateColumn() updatedAt: Date;
  @BeforeInsert() setInsertDefaults() {
    const now = new Date();
    this.id ??= randomUUID();
    this.createdAt ??= now;
    this.updatedAt ??= now;
  }
  @BeforeUpdate() setUpdatedAt() { this.updatedAt = new Date(); }
}
