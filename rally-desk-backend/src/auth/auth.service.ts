import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { DataSource, EntityManager, QueryFailedError, Repository } from 'typeorm';
import { AppRoleName, BootstrapAdminDto, CreateUserDto, LoginDto, UpdateUserDto } from './auth.dto';
import { AppRole, AppUser, UserRole } from './auth.entities';

const scrypt = promisify(scryptCallback);
export interface AuthPrincipal { sub: string; email: string; displayName: string; roles: AppRoleName[]; activeRole: AppRoleName; exp: number; }

@Injectable()
export class AuthService {
  private readonly secret = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'rallydesk-local-development-secret-change-me');

  constructor(
    @InjectRepository(AppUser) private readonly users: Repository<AppUser>,
    @InjectRepository(AppRole) private readonly roles: Repository<AppRole>,
    @InjectRepository(UserRole) private readonly userRoles: Repository<UserRole>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    if (!this.secret) throw new Error('JWT_SECRET must be set before running the API in production.');
  }

  async bootstrapStatus() { return { needsSetup: (await this.users.count()) === 0 }; }

  async bootstrapAdmin(dto: BootstrapAdminDto) {
    if (await this.users.count()) throw new ConflictException('Initial Admin setup has already been completed.');
    const admin = await this.roles.findOneBy({ name: 'Admin' });
    if (!admin) throw new ConflictException('Role records are missing. Import database/schema.sql first.');
    const user = await this.users.save(this.users.create({ email: dto.email.trim().toLowerCase(), displayName: dto.displayName.trim(), passwordHash: await this.hashPassword(dto.password), active: true }));
    await this.userRoles.save(this.userRoles.create({ userId: user.id, roleId: admin.id }));
    return this.login({ email: dto.email, password: dto.password, activeRole: 'Admin' });
  }

  async login(dto: LoginDto) {
    const user = await this.users.findOneBy({ email: dto.email.trim().toLowerCase() });
    if (!user?.active || !(await this.verifyPassword(dto.password, user.passwordHash))) throw new UnauthorizedException('Email or password is incorrect.');
    const roles = await this.getRoleNames(user.id);
    if (!roles.length) throw new UnauthorizedException('This account has no assigned roles. Contact an Admin.');
    const activeRole = dto.activeRole ?? roles[0];
    if (!roles.includes(activeRole)) throw new UnauthorizedException('This account does not have the selected role.');
    return this.session(user, roles, activeRole);
  }

  async selectRole(principal: AuthPrincipal, activeRole: AppRoleName) {
    if (!principal.roles.includes(activeRole)) throw new UnauthorizedException('This account does not have the selected role.');
    const user = await this.users.findOneBy({ id: principal.sub, active: true });
    if (!user) throw new UnauthorizedException('This account is inactive.');
    return this.session(user, principal.roles, activeRole);
  }

  async current(principal: AuthPrincipal) {
    const user = await this.users.findOneBy({ id: principal.sub, active: true });
    if (!user) throw new UnauthorizedException('This account is inactive.');
    const roles = await this.getRoleNames(user.id);
    return this.publicUser(user, roles, principal.activeRole);
  }

  async validatePrincipal(principal: AuthPrincipal): Promise<AuthPrincipal> {
    const user = await this.users.findOneBy({ id: principal.sub, active: true });
    if (!user) throw new UnauthorizedException('This account is inactive.');
    const roles = await this.getRoleNames(user.id);
    if (!roles.length) throw new UnauthorizedException('This account has no assigned roles.');
    return { ...principal, email: user.email, displayName: user.displayName, roles, activeRole: roles.includes(principal.activeRole) ? principal.activeRole : roles[0] };
  }

  async listUsers() {
    const users = await this.users.createQueryBuilder('user')
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'DESC')
      .getMany();
    return Promise.all(users.map(async (user) => ({ id: user.id, email: user.email, displayName: user.displayName, active: user.active, createdAt: user.createdAt, roles: await this.getRoleNames(user.id) })));
  }

  async createUser(dto: CreateUserDto) {
    if (dto.roles.includes('Player')) throw new BadRequestException('Player accounts must be created from the Players module.');
    const uniqueRoles = [...new Set(dto.roles)];
    const roleRows = await this.roles.findBy(uniqueRoles.map((name) => ({ name })));
    if (roleRows.length !== uniqueRoles.length) throw new NotFoundException('One or more selected roles are missing from the database.');
    try {
      const user = await this.users.save(this.users.create({ email: dto.email.trim().toLowerCase(), displayName: dto.displayName.trim(), passwordHash: await this.hashPassword(dto.password), active: true }));
      await this.userRoles.save(roleRows.map((role) => this.userRoles.create({ userId: user.id, roleId: role.id })));
      return { id: user.id, email: user.email, displayName: user.displayName, active: user.active, roles: uniqueRoles };
    } catch (error) {
      if (error instanceof QueryFailedError && (error as QueryFailedError & { driverError?: { code?: string } }).driverError?.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('A user with this email already exists.');
      }
      throw error;
    }
  }

  async updateUser(id: string, dto: UpdateUserDto, actorId: string) {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const uniqueRoles = [...new Set(dto.roles)];
    const roleRows = await this.roles.findBy(uniqueRoles.map((name) => ({ name })));
    if (roleRows.length !== uniqueRoles.length) throw new NotFoundException('One or more selected roles are missing from the database.');
    try {
      return await this.dataSource.transaction(async (manager) => {
        const userRepo = manager.getRepository(AppUser);
        const userRoleRepo = manager.getRepository(UserRole);
        const user = await userRepo.findOneBy({ id });
        if (!user) throw new NotFoundException('User account not found.');
        if (actorId === id && !dto.active) throw new BadRequestException('You cannot deactivate your own account.');

        const currentlyPlayer = (await this.getRoleNames(id)).includes('Player');
        if (uniqueRoles.includes('Player') && !currentlyPlayer) {
          throw new BadRequestException('Player accounts must be created from the Players module.');
        }
        const currentlyAdmin = (await this.getRoleNames(id)).includes('Admin');
        if (currentlyAdmin && (!dto.active || !uniqueRoles.includes('Admin'))) {
          const activeAdmins = await manager.createQueryBuilder(AppUser, 'u')
            .innerJoin(UserRole, 'ur', 'ur.userId = u.id')
            .innerJoin(AppRole, 'r', 'r.id = ur.roleId')
            .where('u.active = :active', { active: true }).andWhere('r.name = :role', { role: 'Admin' }).getCount();
          if (activeAdmins <= 1) throw new BadRequestException('At least one active Admin account must remain.');
        }

        user.email = normalizedEmail;
        user.displayName = dto.displayName.trim();
        user.active = dto.active;
        await userRepo.save(user);
        await userRoleRepo.delete({ userId: id });
        await userRoleRepo.save(roleRows.map((role) => userRoleRepo.create({ userId: id, roleId: role.id })));
        return { id: user.id, email: user.email, displayName: user.displayName, active: user.active, roles: uniqueRoles };
      });
    } catch (error) {
      if (error instanceof QueryFailedError && (error as QueryFailedError & { driverError?: { code?: string } }).driverError?.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('A user with this email already exists.');
      }
      throw error;
    }
  }

  async createPlayerAccount(manager: EntityManager, email: string, displayName: string, password: string) {
    const role = await manager.getRepository(AppRole).findOneBy({ name: 'Player' });
    if (!role) throw new NotFoundException('Player role is missing from the database.');
    try {
      const userRepo = manager.getRepository(AppUser);
      const user = await userRepo.save(userRepo.create({
        email: email.trim().toLowerCase(),
        displayName: displayName.trim(),
        passwordHash: await this.hashPassword(password),
        active: true,
      }));
      await manager.getRepository(UserRole).save(manager.getRepository(UserRole).create({ userId: user.id, roleId: role.id }));
    } catch (error) {
      if (error instanceof QueryFailedError && (error as QueryFailedError & { driverError?: { code?: string } }).driverError?.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('A sign-in account with this email already exists.');
      }
      throw error;
    }
  }

  verifyToken(token: string): AuthPrincipal | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const [header, payload, signature] = parts;
      const expected = this.sign(`${header}.${payload}`);
      const actualBuffer = Buffer.from(signature);
      const expectedBuffer = Buffer.from(expected);
      if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AuthPrincipal;
      if (!decoded.sub || !decoded.exp || decoded.exp <= Math.floor(Date.now() / 1000)) return null;
      return decoded;
    } catch { return null; }
  }

  private async session(user: AppUser, roles: AppRoleName[], activeRole: AppRoleName) {
    const context = this.publicUser(user, roles, activeRole);
    const now = Math.floor(Date.now() / 1000);
    const payload: AuthPrincipal = { ...context, sub: user.id, exp: now + 60 * 60 * 8 };
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const unsigned = `${header}.${body}`;
    return { accessToken: `${unsigned}.${this.sign(unsigned)}`, user: context };
  }

  private publicUser(user: AppUser, roles: AppRoleName[], activeRole: AppRoleName) {
    return { id: user.id, email: user.email, displayName: user.displayName, roles, activeRole };
  }

  private async getRoleNames(userId: string): Promise<AppRoleName[]> {
    const assignments = await this.userRoles.findBy({ userId });
    if (!assignments.length) return [];
    const roles = await this.roles.findBy(assignments.map((assignment) => ({ id: assignment.roleId })));
    return roles.map((role) => role.name as AppRoleName);
  }

  private sign(value: string) { return createHmac('sha256', this.secret).update(value).digest('base64url'); }

  private async hashPassword(password: string) {
    const salt = randomBytes(16).toString('hex');
    const derived = await scrypt(password, salt, 64) as Buffer;
    return `scrypt$${salt}$${derived.toString('hex')}`;
  }

  private async verifyPassword(password: string, stored: string) {
    const [scheme, salt, hash] = stored.split('$');
    if (scheme !== 'scrypt' || !salt || !hash) return false;
    const actual = await scrypt(password, salt, 64) as Buffer;
    const expected = Buffer.from(hash, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }
}
