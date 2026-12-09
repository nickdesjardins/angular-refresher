import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AuthStore } from '../../../core/auth/auth-store';
import { LAB_PATHS } from '../lab-paths';

/**
 * Functional `canActivate` guard: only signed-in users may open the route.
 *
 * THEN: an `@Injectable()` class implementing `CanActivate`, listed in an NgModule's `providers`,
 * that called `router.navigate(['/login'])` and returned `false`.
 * NOW: a plain function. The router runs it in an injection context, so it can `inject()` what it
 * needs, and returning a `UrlTree` IS the redirect: the router cancels this navigation and starts a
 * new one to that URL. (Return a `RedirectCommand` instead when you need navigation options such
 * as `replaceUrl` or `skipLocationChange`; see feature-resolver.ts.)
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthStore);
  const router = inject(Router);
  const log = inject(ActivityLog);

  const user = auth.user();
  if (user) {
    log.add('guard', `authGuard: ${state.url} allowed for "${user.name}" (${user.role})`, 'success');
    return true;
  }

  log.add('guard', `authGuard: ${state.url} needs a signed-in user, redirecting to ${LAB_PATHS.login}`, 'warn');
  // `state.url` is where the user was going; the login page sends them back there afterwards.
  return router.createUrlTree([LAB_PATHS.login], { queryParams: { returnUrl: state.url } });
};
