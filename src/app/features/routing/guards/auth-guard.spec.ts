import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  PartialMatchRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AuthStore } from '../../../core/auth/auth-store';
import { adminOnlyMatch } from './admin-only-match';
import { authGuard } from './auth-guard';

/**
 * Functional guards are plain functions, but they call inject(), so a unit test runs them inside
 * TestBed.runInInjectionContext(). The router arguments are stubs holding only what the guard reads.
 */
describe('authGuard', () => {
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/routing/admin' } as RouterStateSnapshot;
  const runGuard = () => TestBed.runInInjectionContext(() => authGuard(route, state));

  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));

  it('lets a signed-in user through', () => {
    TestBed.inject(AuthStore).login('Ada');

    expect(runGuard()).toBe(true);
    expect(TestBed.inject(ActivityLog).entries().at(-1)).toMatchObject({
      source: 'guard',
      level: 'success',
      message: 'authGuard: /routing/admin allowed for "Ada" (viewer)',
    });
  });

  it('redirects a signed-out user to the login page, remembering the requested URL', () => {
    const result = runGuard();

    // Returning a UrlTree is how a guard redirects: the router cancels this navigation and
    // starts a new one to the tree's URL.
    expect(result).toBeInstanceOf(UrlTree);
    const tree = result as UrlTree;
    expect(tree.queryParams).toEqual({ returnUrl: '/routing/admin' });
    expect(TestBed.inject(Router).serializeUrl(tree)).toBe('/routing/login?returnUrl=%2Frouting%2Fadmin');
  });
});

describe('adminOnlyMatch', () => {
  const runGuard = () =>
    TestBed.runInInjectionContext(() => adminOnlyMatch({ path: 'admin' }, [], {} as PartialMatchRouteSnapshot));

  it('matches for admins', () => {
    TestBed.inject(AuthStore).login('Grace', 'admin');

    expect(runGuard()).toBe(true);
  });

  it('does not match for viewers, so the router tries the next route config', () => {
    TestBed.inject(AuthStore).login('Ada', 'viewer');

    expect(runGuard()).toBe(false);
    expect(TestBed.inject(ActivityLog).entries().at(-1)?.message).toContain('skips this "admin" config');
  });

  it('does not match when nobody is signed in', () => {
    expect(runGuard()).toBe(false);
  });
});
