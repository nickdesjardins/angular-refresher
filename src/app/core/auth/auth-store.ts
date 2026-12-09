import { computed, inject, Service, signal } from '@angular/core';
import { ActivityLog } from '../activity-log/activity-log';

export type Role = 'viewer' | 'admin';

export interface DemoUser {
  readonly name: string;
  readonly role: Role;
}

/**
 * A pretend authentication session, kept in memory (a page reload signs you out).
 *
 * Used by the Routing lab: the functional `authGuard` reads `isLoggedIn()`, and the
 * `authTokenInterceptor` attaches `token()` as an `Authorization: Bearer ...` header.
 *
 * Deliberately NOT persisted to localStorage: the static (prerendered) HTML is identical for every
 * visitor, so session-specific UI must only appear after the app boots in the browser.
 */
@Service()
export class AuthStore {
  private readonly log = inject(ActivityLog);
  private readonly _user = signal<DemoUser | null>(null);
  private readonly _expired = signal(false);

  readonly user = this._user.asReadonly();
  readonly isLoggedIn = computed(() => this._user() !== null);
  readonly isAdmin = computed(() => this._user()?.role === 'admin');

  /**
   * Fake bearer token. Derived state, so it can never drift out of sync with `user`.
   * After `expireSession()` it becomes `demo.expired`, which the fake API rejects with 401.
   */
  readonly token = computed(() => {
    const user = this._user();
    if (!user) {
      return null;
    }
    return this._expired() ? 'demo.expired' : `demo.${user.role}.${encodeURIComponent(user.name)}`;
  });

  login(name: string, role: Role = 'viewer'): void {
    const trimmed = name.trim() || 'guest';
    this._expired.set(false);
    this._user.set({ name: trimmed, role });
    this.log.add('app', `Signed in as "${trimmed}" (${role})`, 'success');
  }

  logout(reason = 'Signed out'): void {
    if (this._user() === null) {
      return;
    }
    this._expired.set(false);
    this._user.set(null);
    this.log.add('app', reason);
  }

  /**
   * Simulates a server-side session timeout: the user still *looks* signed in, but the next API
   * call is rejected with 401 and `unauthorizedInterceptor` signs them out.
   */
  expireSession(): void {
    if (this._user() === null) {
      return;
    }
    this._expired.set(true);
    this.log.add('app', 'Session token expired (simulated). The next API call will get a 401.', 'warn');
  }
}
