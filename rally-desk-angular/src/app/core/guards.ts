import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from './store';

/** Blocks a court-services route unless the super admin has enabled that module. */
export const moduleGuard: CanActivateFn = (route) => {
  const store = inject(Store);
  const key = route.params['key'] ?? route.data['moduleKey'];
  return store.isEnabled(key) || inject(Router).createUrlTree(['/admin']);
};
