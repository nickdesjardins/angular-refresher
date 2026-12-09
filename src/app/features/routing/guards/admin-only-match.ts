import { inject } from '@angular/core';
import { CanMatchFn } from '@angular/router';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AuthStore } from '../../../core/auth/auth-store';

/**
 * Functional `canMatch` guard: the route config it sits on only *matches* the URL for admins.
 *
 * Unlike `canActivate`, returning `false` does not cancel the navigation. The router behaves as if
 * the route did not exist and keeps trying the routes that follow, so two configs can share a path
 * and serve different variants (see the two `admin` routes in routing.routes.ts). It also runs
 * before any lazy code for the route is downloaded, which is why it replaced the deprecated `canLoad`.
 */
export const adminOnlyMatch: CanMatchFn = (route) => {
  const auth = inject(AuthStore);
  const log = inject(ActivityLog);

  if (auth.isAdmin()) {
    log.add('guard', `adminOnlyMatch (canMatch): admin, so the admin-only "${route.path}" route matches`, 'success');
    return true;
  }
  log.add(
    'guard',
    `adminOnlyMatch (canMatch): not an admin, so the router skips this "${route.path}" config and tries the next one`,
  );
  return false;
};
