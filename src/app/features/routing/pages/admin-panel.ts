import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthStore } from '../../../core/auth/auth-store';
import { AdminStats } from '../../../core/http/api-models';
import { httpErrorText, httpStatusOf } from '../http-error-text';
import { LAB_PATHS } from '../lab-paths';

/** Which `admin` route config matched, from the route's static `data` (see routing.routes.ts). */
export type AdminVariant = 'admin' | 'signed-in';

type StatsOutcome =
  | { readonly kind: 'loading' }
  | { readonly kind: 'ok'; readonly stats: AdminStats; readonly rows: readonly CategoryRow[] }
  | { readonly kind: 'forbidden' | 'unauthorized' | 'failed'; readonly message: string };

interface CategoryRow {
  readonly category: string;
  readonly count: number;
}

/**
 * /routing/admin, reachable through two route configs (canMatch for admins, authGuard for any
 * signed-in user). It calls the protected `GET /api/admin/stats`; authTokenInterceptor adds the
 * Authorization header, and the fake API answers 200 (admin), 403 (viewer) or 401 (expired token).
 */
@Component({
  selector: 'app-admin-panel',
  imports: [RouterLink],
  template: `
    <div class="space-y-5">
      <div>
        <h3 data-route-focus tabindex="-1" class="text-xl font-semibold text-slate-900">Admin area</h3>
        <p class="mt-1 text-sm leading-relaxed text-slate-700">
          A guarded route that calls a protected API. The outcome depends on who is signed in when the
          request is sent.
        </p>
      </div>

      <div class="rounded-lg border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950">
        @if (variant() === 'admin') {
          <p>
            <strong>Matched: the admin-only route.</strong>
            <code class="code-inline">adminOnlyMatch</code> (canMatch) returned true, so the router used the first
            <code class="code-inline">admin</code> config. That config has no <code class="code-inline">authGuard</code>,
            so no canActivate guard ran.
          </p>
        } @else {
          <p>
            <strong>Matched: the signed-in route.</strong>
            <code class="code-inline">adminOnlyMatch</code> (canMatch) returned false, so the router skipped the first
            <code class="code-inline">admin</code> config and matched the next one, where
            <code class="code-inline">authGuard</code> (canActivate) let you in.
          </p>
        }
        <p class="mt-1">
          The <code class="code-inline">variant</code> input comes from that config's static
          <code class="code-inline">data</code>. Guards only run during navigation: signing in or out here does
          not re-run them until you navigate again.
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- aria-disabled, not disabled: a disabled button would drop keyboard focus to <body>. -->
        <button
          type="button"
          class="btn btn-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
          [attr.aria-disabled]="stats.isLoading() ? 'true' : null"
          (click)="reload()"
        >
          {{ stats.isLoading() ? 'Loading…' : 'Reload stats' }}
        </button>
        <p class="text-sm text-slate-700">
          <code class="code-inline">GET /api/admin/stats</code>, sent as: {{ sentAs() }}
        </p>
      </div>

      @if (sessionChanged()) {
        <p class="text-sm font-medium text-slate-800">
          Your session changed after this request was sent. Reload the stats to see the new outcome.
        </p>
      }

      <p role="status" class="text-sm font-medium text-slate-800">{{ statusText() }}</p>

      @let result = outcome();
      @if (result.kind === 'ok') {
        <table class="w-full max-w-md text-left text-sm">
          <caption class="mb-2 text-left text-slate-700">
            Features per category, generated for {{ result.stats.generatedFor }} (newest: Angular
            {{ result.stats.newestVersion }})
          </caption>
          <thead class="border-b border-slate-300 text-slate-700">
            <tr>
              <th scope="col" class="py-1 font-semibold">Category</th>
              <th scope="col" class="py-1 text-right font-semibold">Features</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200">
            @for (row of result.rows; track row.category) {
              <tr>
                <th scope="row" class="py-1 font-normal text-slate-800">{{ row.category }}</th>
                <td class="py-1 text-right font-mono text-slate-900">{{ row.count }}</td>
              </tr>
            }
          </tbody>
          <tfoot class="border-t border-slate-300">
            <tr>
              <th scope="row" class="py-1 font-semibold text-slate-900">Total</th>
              <td class="py-1 text-right font-mono font-semibold text-slate-900">{{ result.stats.totalFeatures }}</td>
            </tr>
          </tfoot>
        </table>
      } @else if (result.kind === 'forbidden') {
        <div class="rounded-lg border border-rose-700 bg-rose-50 p-3 text-sm text-rose-900">
          <p><strong>403 Forbidden.</strong> {{ result.message }}</p>
          <p class="mt-1">
            Guards only decide which pages you may open; the API still checks the role on every request. Sign in
            as an admin in the control panel below, then reload.
          </p>
        </div>
      } @else if (result.kind === 'unauthorized') {
        <div class="rounded-lg border border-rose-700 bg-rose-50 p-3 text-sm text-rose-900">
          <p><strong>401 Unauthorized.</strong> {{ result.message }}</p>
          @if (requestedWith() === null) {
            <p class="mt-1">The request had no Authorization header: nobody was signed in when it was sent.</p>
          } @else {
            <p class="mt-1">
              The API rejected the token.
              @if (sessionChanged()) {
                <code class="code-inline">unauthorizedInterceptor</code> saw the 401, but it only signs out the session
                the request was sent with, not the one you have now.
              } @else {
                <code class="code-inline">unauthorizedInterceptor</code> saw the 401 and called
                <code class="code-inline">AuthStore.logout()</code>, which signed you out.
                @if (!auth.isLoggedIn()) {
                  You can still see this page because guards only run during navigation: open another lab page and
                  come back, and <code class="code-inline">authGuard</code> will send you to the login page.
                }
              }
            </p>
          }
          <p class="mt-2">
            <a class="link" [routerLink]="loginPath" [queryParams]="{ returnUrl: adminPath }">Sign in again</a>
          </p>
        </div>
      } @else if (result.kind === 'failed') {
        <div class="rounded-lg border border-rose-700 bg-rose-50 p-3 text-sm text-rose-900">
          <p><strong>Request failed.</strong> {{ result.message }}</p>
        </div>
      }
    </div>
  `,
})
export class AdminPanel {
  protected readonly auth = inject(AuthStore);

  /** From the matched route's static `data: { variant }` (withComponentInputBinding()). */
  readonly variant = input<AdminVariant>();

  protected readonly loginPath = LAB_PATHS.login;
  protected readonly adminPath = LAB_PATHS.admin;

  /**
   * Sent once when the page opens; "Reload stats" calls reload(). The request deliberately does not
   * read the session: if it re-ran whenever the token changed, the 401 "expired" outcome would be
   * replaced by a new request the moment unauthorizedInterceptor signs you out.
   */
  protected readonly stats = httpResource<AdminStats>(() => '/api/admin/stats');

  /** The token the latest request was sent with (the first request goes out as the page opens). */
  protected readonly requestedWith = signal(this.auth.token());

  /**
   * True when the session no longer matches the one the shown outcome was produced with. The one
   * exception: after a 401, unauthorizedInterceptor's own sign-out is the expected result of that
   * request, not a change made by the user.
   */
  protected readonly sessionChanged = computed(() => {
    const token = this.auth.token();
    if (token === this.requestedWith()) {
      return false;
    }
    return !(this.outcome().kind === 'unauthorized' && token === null);
  });

  protected readonly sentAs = computed(() => {
    const token = this.requestedWith();
    if (token === null) {
      return 'nobody (no Authorization header)';
    }
    return token === 'demo.expired' ? 'an expired session token' : `Bearer ${token}`;
  });

  protected readonly outcome = computed<StatsOutcome>(() => {
    if (this.stats.isLoading()) {
      return { kind: 'loading' };
    }
    const error = this.stats.error();
    if (error) {
      const status = httpStatusOf(error);
      const message = httpErrorText(error);
      if (status === 401) {
        return { kind: 'unauthorized', message };
      }
      return status === 403 ? { kind: 'forbidden', message } : { kind: 'failed', message };
    }
    const stats = this.stats.value();
    if (!stats) {
      return { kind: 'loading' };
    }
    const rows = Object.entries(stats.byCategory)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
    return { kind: 'ok', stats, rows };
  });

  protected readonly statusText = computed(() => {
    const result = this.outcome();
    switch (result.kind) {
      case 'loading':
        return 'Loading the admin stats…';
      case 'ok':
        return '200 OK: admin stats loaded.';
      case 'forbidden':
        return '403 Forbidden: viewers may not read the stats.';
      case 'unauthorized':
        return '401 Unauthorized.';
      case 'failed':
        return `The request failed (${result.message}).`;
    }
  });

  protected reload(): void {
    if (this.stats.isLoading()) {
      return;
    }
    this.requestedWith.set(this.auth.token());
    this.stats.reload();
  }
}
