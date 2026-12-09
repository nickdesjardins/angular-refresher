import { TestBed } from '@angular/core/testing';
import { AuthStore } from './auth-store';

describe('AuthStore', () => {
  let auth: AuthStore;

  beforeEach(() => {
    auth = TestBed.inject(AuthStore);
  });

  it('is signed out by default', () => {
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.token()).toBeNull();
  });

  it('derives the token and role flags from the signed-in user', () => {
    auth.login('Ada', 'admin');

    expect(auth.user()).toEqual({ name: 'Ada', role: 'admin' });
    expect(auth.isAdmin()).toBe(true);
    expect(auth.token()).toBe('demo.admin.Ada');
  });

  it('defaults blank names to "guest" and the role to viewer', () => {
    auth.login('   ');
    expect(auth.user()).toEqual({ name: 'guest', role: 'viewer' });
  });

  it('swaps the token for an expired one, and resets on logout', () => {
    auth.login('Ada');
    auth.expireSession();
    expect(auth.token()).toBe('demo.expired');
    expect(auth.isLoggedIn()).toBe(true);

    auth.logout();
    expect(auth.isLoggedIn()).toBe(false);
    expect(auth.token()).toBeNull();
  });
});
