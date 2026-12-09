import { Component, computed, inject } from '@angular/core';
import { form, FormField, max, min } from '@angular/forms/signals';
import { AuthStore, Role } from '../../../core/auth/auth-store';
import { FailureMode, HttpLabSettings } from '../../../core/http/http-lab-settings';
import { uniqueId } from '../../../shared/utils/unique-id';
import { TestRequests } from './test-requests';

export const MAX_LATENCY_MS = 3000;

const FAILURE_MODES: readonly { readonly value: FailureMode; readonly label: string; readonly hint: string }[] = [
  { value: 'off', label: 'Off', hint: 'Requests succeed.' },
  {
    value: 'once',
    label: 'Once',
    hint: 'The next API request gets a 503, then this switches back to Off. A GET is retried and recovers.',
  },
  { value: 'always', label: 'Always', hint: 'Every API request gets a 503. The retry gives up and the error reaches the page.' },
];

const DEMO_USERS: Readonly<Record<Role, string>> = { viewer: 'Ada', admin: 'Grace' };

/**
 * Knobs for the interceptor chain (registered in app.config.ts). The state lives in two root
 * services, HttpLabSettings and AuthStore, so the fake backend, the interceptors and every lab
 * see the same values.
 *
 * `form()` (Signal Forms) wraps ANY WritableSignal, including one owned by a service: the slider
 * and the radio group below read and write `HttpLabSettings.latencyMs` / `.failureMode` directly.
 * When the backend flips "once" back to "off", the radio buttons follow, because they render the
 * signal. THEN: `[(ngModel)]="settings.latency"` plus a FormsModule import.
 */
@Component({
  selector: 'app-interceptor-panel',
  imports: [FormField, TestRequests],
  template: `
    <div class="space-y-6">
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="panel space-y-4">
          <h3 class="text-lg font-semibold text-slate-900">Simulated server</h3>
          <div>
            <label class="field-label" [for]="ids.latency">
              Latency: <span class="font-mono">{{ settings.latencyMs() }} ms</span>
            </label>
            <input
              type="range"
              step="100"
              class="mt-2 w-full accent-violet-700"
              [id]="ids.latency"
              [formField]="latency"
              [attr.aria-valuetext]="settings.latencyMs() + ' milliseconds'"
              [attr.aria-describedby]="ids.latencyHint"
            />
            <p class="field-hint" [id]="ids.latencyHint">
              Added by <code class="code-inline">fakeBackendInterceptor</code> to every
              <code class="code-inline">/api</code> call (0 to {{ maxLatency }} ms). Raise it to watch resolvers
              hold a navigation.
            </p>
          </div>
          <fieldset>
            <legend class="field-label">Failure mode (HTTP 503)</legend>
            <div class="mt-2 space-y-2 text-sm text-slate-800">
              @for (mode of failureModes; track mode.value) {
                <label class="flex items-start gap-2">
                  <input type="radio" class="mt-1" [value]="mode.value" [formField]="failure" />
                  <span><strong>{{ mode.label }}</strong>: {{ mode.hint }}</span>
                </label>
              }
            </div>
          </fieldset>
          <button type="button" class="btn btn-secondary" (click)="settings.reset()">Reset server settings</button>
        </div>

        <div class="panel space-y-4">
          <h3 class="text-lg font-semibold text-slate-900">Session</h3>
          <p role="status" class="rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-900">{{ sessionText() }}</p>
          <div class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-secondary" (click)="signIn('viewer')">Sign in as viewer</button>
            <button type="button" class="btn btn-secondary" (click)="signIn('admin')">Sign in as admin</button>
            <!-- aria-disabled, not disabled, so "Sign out" keeps keyboard focus after signing out.
                 Both AuthStore methods do nothing while signed out. -->
            <button
              type="button"
              class="btn btn-secondary aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
              [attr.aria-disabled]="auth.isLoggedIn() ? null : 'true'"
              (click)="auth.expireSession()"
            >
              Expire session
            </button>
            <button
              type="button"
              class="btn btn-secondary aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
              [attr.aria-disabled]="auth.isLoggedIn() ? null : 'true'"
              (click)="auth.logout()"
            >
              Sign out
            </button>
          </div>
          <p class="text-sm text-slate-700">
            <code class="code-inline">authTokenInterceptor</code> adds
            <code class="code-inline">Authorization: Bearer &lt;token&gt;</code> to <code class="code-inline">/api/</code>
            requests while you are signed in. "Expire session" keeps you signed in but swaps in a token the API rejects
            with 401, and <code class="code-inline">unauthorizedInterceptor</code> then signs you out.
          </p>
          <p class="text-sm text-slate-700">
            Guards run only when you navigate, so after changing the session here, open a lab page to see
            <code class="code-inline">authGuard</code> and <code class="code-inline">adminOnlyMatch</code> react.
          </p>
        </div>
      </div>

      <app-test-requests />
    </div>
  `,
})
export class InterceptorPanel {
  protected readonly settings = inject(HttpLabSettings);
  protected readonly auth = inject(AuthStore);

  protected readonly maxLatency = MAX_LATENCY_MS;
  protected readonly failureModes = FAILURE_MODES;
  protected readonly ids = { latency: uniqueId('latency'), latencyHint: uniqueId('latency-hint') };

  /** A FieldTree over a single number; `min`/`max` rules also set the range input's attributes. */
  protected readonly latency = form(this.settings.latencyMs, (path) => {
    min(path, 0);
    max(path, MAX_LATENCY_MS);
  });

  /** A FieldTree over a string union; each radio's `value` is one member of FailureMode. */
  protected readonly failure = form(this.settings.failureMode);

  protected readonly sessionText = computed(() => {
    const user = this.auth.user();
    if (!user) {
      return 'Signed out: requests carry no Authorization header.';
    }
    return `Signed in as ${user.name} (${user.role}), token "${this.auth.token()}".`;
  });

  protected signIn(role: Role): void {
    this.auth.login(DEMO_USERS[role], role);
  }
}
