import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import { Store } from './store';

/** Blocks a court-services route unless the super admin has enabled that module. */
export const moduleGuard: CanActivateFn = (route) => {
  const store = inject(Store);
  const auth = inject(AuthService);
  const key = route.params['key'] ?? route.data['moduleKey'];
  return store.isEnabled(key) || (key === 'coaching' && auth.user()?.activeRole === 'Coach') || inject(Router).createUrlTree(['/admin']);
};
