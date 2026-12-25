import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService } from './auth.service';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;
    const request = context.switchToHttp().getRequest();
    const authorization = request.headers.authorization as string | undefined;
    const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
    const principal = token ? this.auth.verifyToken(token) : null;
    if (!principal) throw new UnauthorizedException('Sign in to continue.');
    request.user = await this.auth.validatePrincipal(principal);
    if (/^\/(memberships|membership-batches)(\/|$)/.test(request.path) && !['Admin', 'Organizer', 'Manager', 'Receptionist'].includes(request.user.activeRole)) {
      throw new ForbiddenException('Your role cannot access court membership records.');
    }
    if (request.user.activeRole === 'Player') {
      const path = request.path as string;
      const allowedSessionOperation = (path === '/auth/me' && request.method === 'GET') || (path === '/auth/role' && request.method === 'POST');
      const allowedReadOnlyRecord = request.method === 'GET' && /^\/(players|tournaments)(\/|$)/.test(path);
      if (!allowedSessionOperation && !allowedReadOnlyRecord) {
        throw new ForbiddenException('Player accounts can only view tournament and player records.');
      }
    }
    if (request.user.activeRole === 'Coach') {
      const path = request.path as string;
      const allowedCoachingRoute = path.startsWith('/coaching/');
      const allowedPlayerOperation = path === '/players' && ['GET', 'POST'].includes(request.method);
      const allowedSessionOperation = ['/auth/me', '/auth/role'].includes(path);
      if (!allowedCoachingRoute && !allowedPlayerOperation && !allowedSessionOperation) {
        throw new ForbiddenException('Coach accounts can only access coaching and student records.');
      }
    }
    return true;
  }
}
