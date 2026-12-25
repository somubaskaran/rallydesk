import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.restore().pipe(map((user) => {
    if (!user) return router.createUrlTree(['/login']);
    if (user.activeRole === 'Coach' && route.data['coachAllowed'] !== true) return router.createUrlTree(['/ops/coaching/students']);
    if (user.activeRole === 'Player') {
      const path = state.url.split(/[?#]/, 1)[0].replace(/\/$/, '');
      const allowedReadOnlyRoute = ['/tournaments', '/players'].some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
      const writeRoute = path === '/tournaments/new' || path === '/players/new' || /^\/players\/[^/]+\/edit$/.test(path);
      if (!allowedReadOnlyRoute || writeRoute) return router.createUrlTree(['/tournaments']);
    }
    if (user.activeRole === 'Organizer') {
      const path = state.url.split(/[?#]/, 1)[0].replace(/\/$/, '');
      const allowed = ['/tournaments', '/players'].some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
      if (!allowed) return router.createUrlTree(['/tournaments']);
    }
    if (route.data['membershipAllowed'] === true && !['Admin', 'Organizer', 'Manager', 'Receptionist'].includes(user.activeRole)) return router.createUrlTree(['/dashboard']);
    return true;
  }));
};
