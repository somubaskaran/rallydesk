import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.restore().pipe(map((user) => {
    if (!user) return router.createUrlTree(['/login']);
    if (user.activeRole === 'Coach' && route.data['coachAllowed'] !== true) return router.createUrlTree(['/ops/coaching/students']);
    if (route.data['membershipAllowed'] === true && !['Admin', 'Organizer', 'Manager', 'Receptionist'].includes(user.activeRole)) return router.createUrlTree(['/dashboard']);
    return true;
  }));
};
