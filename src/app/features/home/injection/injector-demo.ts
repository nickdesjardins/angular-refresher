import { Component, inject } from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AuthStore } from '../../../core/auth/auth-store';
import { ClickCounter } from './click-counter';

/**
 * Live DI example: two root singletons and one service owned by this component.
 *
 * `providers: [ClickCounter]` gives every <app-injector-demo> its own element injector holding
 * its own ClickCounter. AuthStore and ActivityLog are `@Service()` singletons from the root
 * injector, shared with every other page.
 *
 * THEN: `private auth: AuthService` and `private log: ActivityLogService` as constructor parameters,
 * with both services listed in an NgModule's `providers`.
 */
@Component({
  selector: 'app-injector-demo',
  providers: [ClickCounter],
  template: `
    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <div class="panel flex flex-col">
        <p class="text-xs font-semibold tracking-wide text-violet-700 uppercase">Root singleton</p>
        <h4 class="mt-1 font-mono font-semibold text-slate-900">AuthStore</h4>
        <p class="mt-2 text-sm text-slate-700">
          @if (auth.user(); as user) {
            Signed in as <strong class="text-slate-900">{{ user.name }}</strong> ({{ user.role }}).
          } @else {
            Signed out.
          }
        </p>
        <div class="mt-auto pt-4">
          <!-- One button whose label changes, so keyboard focus is never lost. -->
          <button type="button" class="btn btn-secondary" (click)="toggleSignIn()">
            {{ auth.isLoggedIn() ? 'Sign out' : 'Sign in as Ada' }}
          </button>
        </div>
      </div>

      <div class="panel flex flex-col">
        <p class="text-xs font-semibold tracking-wide text-violet-700 uppercase">Root singleton</p>
        <h4 class="mt-1 font-mono font-semibold text-slate-900">ActivityLog</h4>
        <p class="mt-2 text-sm text-slate-700">
          {{ log.count() }} {{ log.count() === 1 ? 'entry' : 'entries' }} in the shared log, from every lab.
        </p>
        <div class="mt-auto pt-4">
          <button type="button" class="btn btn-secondary" (click)="addLogEntry()">Write a log entry</button>
        </div>
      </div>

      <div class="panel flex flex-col">
        <p class="text-xs font-semibold tracking-wide text-violet-700 uppercase">Element injector</p>
        <h4 class="mt-1 font-mono font-semibold text-slate-900">ClickCounter</h4>
        <p class="mt-2 text-sm text-slate-700">
          Count: <strong class="text-slate-900">{{ counter.count() }}</strong>, owned by this component.
        </p>
        <div class="mt-auto pt-4">
          <button type="button" class="btn btn-secondary" (click)="counter.increment()">Count a click</button>
        </div>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class InjectorDemo {
  // inject() runs in a field initializer: an injection context, like the constructor.
  protected readonly auth = inject(AuthStore);
  protected readonly log = inject(ActivityLog);
  protected readonly counter = inject(ClickCounter);

  protected toggleSignIn(): void {
    if (this.auth.isLoggedIn()) {
      this.auth.logout('Signed out from the overview page');
    } else {
      this.auth.login('Ada', 'viewer');
    }
  }

  protected addLogEntry(): void {
    this.log.add('di', 'Written by <app-injector-demo> through inject(ActivityLog): the same instance every lab uses');
  }
}
