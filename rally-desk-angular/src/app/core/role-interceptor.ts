import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Store } from './store';

/** Temporary: sends the selected role so the API can enforce view-only access. Replaced by JWT later. */
export const roleHeader: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { 'x-role': inject(Store).role() } }));
