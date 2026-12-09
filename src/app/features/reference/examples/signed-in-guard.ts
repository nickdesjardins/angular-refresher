import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from '../../../core/auth/auth-store';

/**
 * Testing-guide example: a functional guard. It lets signed-in users through and sends everyone
 * else to /login, remembering where they wanted to go. Tested in signed-in-guard.spec.ts with
 * `TestBed.runInInjectionContext()`, because inject() only works inside an injection context.
 */
export const signedInGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthStore).isLoggedIn()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
