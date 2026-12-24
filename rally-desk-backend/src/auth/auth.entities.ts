import { randomUUID } from 'node:crypto';
import { BeforeInsert, BeforeUpdate, Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('app_users')
export class AppUser {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 254, unique: true }) email: string;
  @Column({ length: 255 }) passwordHash: string;
  @Column({ length: 120 }) displayName: string;
  @Column({ type: 'boolean', default: true }) active: boolean;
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

@Entity('roles')
export class AppRole {
  @PrimaryColumn('char', { length: 36 }) id: string;
  @Column({ length: 40, unique: true }) code: string;
  @Column({ length: 80, unique: true }) name: string;
}

@Entity('user_roles')
export class UserRole {
  @PrimaryColumn('char', { length: 36 }) userId: string;
  @PrimaryColumn('char', { length: 36 }) roleId: string;
}
