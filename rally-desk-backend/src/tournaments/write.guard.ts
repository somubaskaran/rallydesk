import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class WriteGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    if (req.method === 'GET') return true;
    const role = req.user?.activeRole;
    if (/^\/coaching\//.test(req.path) && role === 'Coach') return true;
    if (req.path === '/players' && req.method === 'POST' && role === 'Coach') return true;
    if (/^\/(memberships|membership-batches)(\/|$)/.test(req.path) && ['Manager', 'Receptionist'].includes(role)) return true;
    const isMatchStart = /\/tournaments\/[^/]+\/events\/[^/]+\/matches\/[^/]+\/start\/?$/.test(req.path);
    if (isMatchStart) return req.method === 'POST' && ['Admin', 'Organizer', 'Umpire', 'Referee'].includes(role);
    const isPointScoring = /\/tournaments\/[^/]+\/events\/[^/]+\/matches\/[^/]+\/points(?:\/last)?\/?$/.test(req.path);
    if (isPointScoring) return ['POST', 'DELETE'].includes(req.method) && ['Admin', 'Organizer', 'Umpire', 'Referee'].includes(role);
    if (role === 'Admin' || role === 'Organizer') return true;
    const isOfficialScoringAction = /\/tournaments\/[^/]+\/events\/[^/]+\/matches\/[^/]+\/(result|points|start)(\/last)?\/?$/.test(req.path);
    if (isOfficialScoringAction && ['PATCH', 'POST', 'DELETE'].includes(req.method) && (role === 'Umpire' || role === 'Referee')) return true;
    throw new ForbiddenException('Your role can view records but not change them.');
  }
}
