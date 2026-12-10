import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

/**
 * Temporary role check using an x-role header sent by the Angular app.
 * Replace with JWT authentication and real role claims in the login story.
 */
@Injectable()
export class WriteGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    if (req.method === 'GET') return true;
    const role = req.headers['x-role'];
    if (role === 'Admin' || role === 'Organizer') return true;
    const isOfficialScoringAction = /\/tournaments\/[^/]+\/events\/[^/]+\/matches\/[^/]+\/(result|points)(\/last)?\/?$/.test(req.path);
    if (isOfficialScoringAction && ['PATCH', 'POST', 'DELETE'].includes(req.method) && (role === 'Umpire' || role === 'Referee')) return true;
    throw new ForbiddenException('Your role can view records but not change them.');
  }
}
