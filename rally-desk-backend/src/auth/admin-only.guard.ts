import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';

@Injectable()
export class AdminOnlyGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const user = context.switchToHttp().getRequest().user as { activeRole?: string } | undefined;
    if (user?.activeRole === 'Admin') return true;
    throw new ForbiddenException('Only an Admin can manage user accounts.');
  }
}
