import { HttpClient, HttpContext, HttpResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { MAX_RETRIES, SKIP_ACTIVITY_LOG } from '../../../core/http/http-context';
import { uniqueId } from '../../../shared/utils/unique-id';
import { httpErrorText } from '../http-error-text';

export interface TestRequest {
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly method: 'GET' | 'POST';
  readonly url: string;
  readonly body?: unknown;
  /** Per-request metadata for the interceptors (HttpContextToken values). */
  readonly context?: () => HttpContext;
}

export interface TestResult {
  readonly sequence: number;
  readonly label: string;
  readonly ok: boolean;
  readonly text: string;
}

export const TEST_REQUESTS: readonly TestRequest[] = [
  {
    id: 'features',
    label: 'GET /api/features',
    description: 'An ordinary request. With failure mode "once" it fails, is retried and still succeeds.',
    method: 'GET',
    url: '/api/features',
  },
  {
    id: 'admin',
    label: 'GET /api/admin/stats',
    description:
      'Needs the Authorization header: 200 for admins, 403 for viewers, 401 when signed out or with an expired token (then unauthorizedInterceptor signs you out).',
    method: 'GET',
    url: '/api/admin/stats',
  },
  {
    id: 'missing',
    label: 'GET /api/features/does-not-exist',
    description: 'A 404. Client errors are never retried: asking again would not help.',
    method: 'GET',
    url: '/api/features/does-not-exist',
  },
  {
    id: 'no-retry',
    label: 'GET /api/features with MAX_RETRIES = 0',
    description: 'Opts out of retries with an HttpContextToken. With failure mode "once" this one fails.',
    method: 'GET',
    url: '/api/features',
    context: () => new HttpContext().set(MAX_RETRIES, 0),
  },
  {
    id: 'silent',
    label: 'GET /api/echo with SKIP_ACTIVITY_LOG',
    description: 'loggingInterceptor skips it, so no → / ← lines appear in the HTTP log; the result shows only here.',
    method: 'GET',
    url: '/api/echo?value=quiet',
    context: () => new HttpContext().set(SKIP_ACTIVITY_LOG, true),
  },
  {
    id: 'post',
    label: 'POST /api/registrations',
    description: 'POSTs are never retried (repeating one could create a duplicate), so failure mode "once" makes it fail.',
    method: 'POST',
    url: '/api/registrations',
    body: { username: 'lab-test' },
  },
];

const MAX_RESULTS = 5;

/**
 * Buttons that send one request each through the real interceptor chain, with the outcome shown
 * in a polite live region. Plain HttpClient calls: an imperative "send now" is what subscribe()
 * is for, and takeUntilDestroyed() cancels anything still in flight if the lab is closed.
 */
@Component({
  selector: 'app-test-requests',
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Send a test request</h3>
      <p class="mt-1 text-sm text-slate-700">
        Each button goes through the same chain as the pages above. Combine them with the failure mode and the
        session buttons.
      </p>
      <ul class="mt-4 space-y-3">
        @for (request of requests; track request.id) {
          <li class="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-3">
            <button
              type="button"
              class="btn btn-secondary shrink-0 justify-start font-mono text-xs sm:w-80"
              [attr.aria-describedby]="descriptionId(request)"
              (click)="send(request)"
            >
              {{ request.label }}
            </button>
            <p class="text-sm text-slate-700" [id]="descriptionId(request)">{{ request.description }}</p>
          </li>
        }
      </ul>

      <p role="status" class="mt-4 rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm text-slate-900">{{ status() }}</p>
      @if (results().length > 0) {
        <ol class="mt-2 space-y-1 text-sm" aria-label="Recent results, newest first">
          @for (result of results(); track result.sequence) {
            <li [class]="result.ok ? 'text-emerald-800' : 'text-rose-800'">
              <span aria-hidden="true">{{ result.ok ? '✓' : '✕' }}</span>
              <span class="font-mono"> {{ result.text }}</span>
            </li>
          }
        </ol>
      }
    </div>
  `,
})
export class TestRequests {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly requests = TEST_REQUESTS;
  protected readonly status = signal('No test request sent yet.');
  protected readonly results = signal<readonly TestResult[]>([]);
  private readonly idPrefix = uniqueId('test-request');
  private sequence = 0;

  protected descriptionId(request: TestRequest): string {
    return `${this.idPrefix}-${request.id}`;
  }

  protected send(request: TestRequest): void {
    const sequence = ++this.sequence;
    const started = performance.now();
    const elapsed = () => `${Math.round(performance.now() - started)} ms`;
    this.status.set(`Sending ${request.label}…`);

    this.call(request)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.record({ sequence, label: request.label, ok: true, text: `${request.label} → ${response.status} in ${elapsed()}` }),
        error: (error: unknown) =>
          this.record({ sequence, label: request.label, ok: false, text: `${request.label} → ${httpErrorText(error)} (${elapsed()})` }),
      });
  }

  private call(request: TestRequest): Observable<HttpResponse<unknown>> {
    const context = request.context?.() ?? new HttpContext();
    return request.method === 'POST'
      ? this.http.post<unknown>(request.url, request.body, { context, observe: 'response' })
      : this.http.get<unknown>(request.url, { context, observe: 'response' });
  }

  private record(result: TestResult): void {
    this.status.set(result.text);
    this.results.update((list) => [result, ...list].slice(0, MAX_RESULTS));
  }
}
