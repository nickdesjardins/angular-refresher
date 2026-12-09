import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { AuthStore } from '../../../core/auth/auth-store';
import { signedInGuard } from './signed-in-guard';

describe('signedInGuard', () => {
  // The helper that "ng generate guard" writes: run the guard inside TestBed's injector.
  const executeGuard: CanActivateFn = (...guardParameters) =>
    TestBed.runInInjectionContext(() => signedInGuard(...guardParameters));
  const route = {} as ActivatedRouteSnapshot;
  const state = { url: '/admin' } as RouterStateSnapshot;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('lets signed-in users through', () => {
    TestBed.inject(AuthStore).login('Ada');

    expect(executeGuard(route, state)).toBe(true);
  });

  it('redirects everyone else to /login with a return URL', () => {
    const result = executeGuard(route, state);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fadmin');
  });
});
