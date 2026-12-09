import { HttpClient, HttpContext } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge, Observable, startWith, Subject, switchMap } from 'rxjs';
import { EchoResponse } from '../../../core/http/api-models';
import { MAX_RETRIES, SKIP_ACTIVITY_LOG } from '../../../core/http/http-context';
import {
  FLATTENING_OPERATORS,
  FlatteningLane,
  FlatteningOperator,
  LaneEntry,
  LaneRequest,
  LaneStatus,
} from './flattening-lane';

/** Deterministic, varying delays: click #1 takes 1200 ms, #2 400 ms, #3 800 ms, then repeat. */
export const ECHO_DELAYS_MS = [1200, 400, 800] as const;

const USE_CASES: Readonly<Record<FlatteningOperator, string>> = {
  switchMap: 'Latest wins: a new request cancels the previous one. Search, typeahead, route params.',
  mergeMap: 'Everything runs in parallel; responses can arrive out of order. Independent requests.',
  concatMap: 'One at a time, in order; the rest wait in a queue. Saves that must not overtake each other.',
  exhaustMap: 'Ignores new requests while one is running. Submit and login buttons (no double submit).',
};

const STATUS_LABEL: Readonly<Record<LaneStatus, string>> = {
  queued: 'queued',
  ignored: 'ignored',
  running: 'in flight',
  completed: 'completed',
  cancelled: 'cancelled',
  failed: 'failed',
};

const STATUS_BADGE: Readonly<Record<LaneStatus, string>> = {
  queued: 'bg-amber-100 text-amber-900',
  ignored: 'bg-slate-200 text-slate-800',
  running: 'bg-sky-100 text-sky-900',
  completed: 'bg-emerald-100 text-emerald-900',
  cancelled: 'bg-fuchsia-100 text-fuchsia-900',
  failed: 'bg-rose-100 text-rose-900',
};

function seconds(ms: number | null): string {
  return `+${((ms ?? 0) / 1000).toFixed(2)} s`;
}

function describeTiming(entry: LaneEntry): string {
  switch (entry.status) {
    case 'queued':
      return `clicked ${seconds(entry.sentAt)}, not sent yet: waiting for the request before it`;
    case 'ignored':
      return `clicked ${seconds(entry.sentAt)}, never sent: another request was running`;
    case 'running':
      return `started ${seconds(entry.startedAt)}`;
    case 'completed':
      return `started ${seconds(entry.startedAt)}, response ${seconds(entry.endedAt)}`;
    case 'cancelled':
      return `started ${seconds(entry.startedAt)}, cancelled ${seconds(entry.endedAt)}`;
    case 'failed':
      return `started ${seconds(entry.startedAt)}, failed ${seconds(entry.endedAt)}`;
  }
}

/**
 * One "Send request" button feeding four lanes. Each click offers the same `GET /api/echo?value=…&delay=…`
 * to the switchMap, mergeMap, concatMap and exhaustMap lanes at once; each operator decides whether it
 * is sent now, later or never, so the same burst of clicks can be compared side by side.
 */
@Component({
  selector: 'app-flattening-playground',
  template: `
    <div class="flex flex-wrap items-center gap-3">
      <button type="button" class="btn btn-primary" (click)="send()">
        Send request #{{ nextId() }} ({{ nextDelay() }} ms)
      </button>
      <button type="button" class="btn btn-secondary" (click)="reset()">Reset</button>
    </div>
    <p class="field-hint">
      Click three or more times within a second. Delays cycle through 1200, 400 and 800 ms, so a later
      request can finish first. These requests carry the SKIP_ACTIVITY_LOG and MAX_RETRIES (0) context tokens:
      four lanes would flood the shared log, and a retry would blur the timing.
    </p>
    <p role="status" class="mt-2 min-h-5 text-sm font-medium text-slate-800">{{ announcement() }}</p>

    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      @for (lane of lanes(); track lane.operator) {
        <div class="flex flex-col rounded-lg border border-slate-200 bg-white p-3">
          <h4 class="font-mono font-semibold text-slate-900">{{ lane.operator }}()</h4>
          <p class="mt-1 text-xs text-slate-700">{{ lane.useCase }}</p>
          <ol class="mt-3 flex-1 space-y-2">
            @for (row of lane.rows; track row.id) {
              <li class="rounded-md bg-slate-50 px-2 py-1.5 text-xs">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono font-semibold text-slate-900">#{{ row.id }} · {{ row.delayMs }} ms</span>
                  <span class="rounded px-1.5 py-0.5 font-medium" [class]="row.badgeClass">{{ row.label }}</span>
                </div>
                <p class="mt-0.5 text-slate-600">{{ row.timing }}</p>
              </li>
            } @empty {
              <li class="text-xs text-slate-600">No requests yet.</li>
            }
          </ol>
          <p class="mt-3 border-t border-slate-200 pt-2 text-xs text-slate-700">
            Responses arrived: <span class="font-mono font-semibold">{{ lane.arrivals }}</span>
          </p>
        </div>
      }
    </div>
  `,
  host: { class: 'block' },
})
export class FlatteningPlayground {
  private readonly http = inject(HttpClient);

  /** Plain field, not a signal: the template never shows it, it only anchors the lane clock. */
  private epoch: number | null = null;

  private readonly laneModels = FLATTENING_OPERATORS.map(
    (operator) =>
      new FlatteningLane(
        operator,
        (request) => this.echo(operator, request),
        () => this.elapsed(),
      ),
  );

  /** Emits on Reset; see the constructor. */
  private readonly restart$ = new Subject<void>();

  protected readonly nextId = signal(1);
  protected readonly nextDelay = computed(() => ECHO_DELAYS_MS[(this.nextId() - 1) % ECHO_DELAYS_MS.length]);
  protected readonly announcement = signal('');

  /** View model for the template: formatting stays out of the lanes and out of the markup. */
  protected readonly lanes = computed(() =>
    this.laneModels.map((lane) => ({
      operator: lane.operator,
      useCase: USE_CASES[lane.operator],
      rows: lane.entries().map((entry) => ({
        id: entry.id,
        delayMs: entry.delayMs,
        label: STATUS_LABEL[entry.status],
        badgeClass: STATUS_BADGE[entry.status],
        timing: describeTiming(entry),
      })),
      arrivals:
        lane
          .arrivalOrder()
          .map((id) => `#${id}`)
          .join(' → ') || 'none yet',
    })),
  );

  constructor() {
    // ONE subscription runs all four lanes. switchMap() on restart$ unsubscribes from the old lane
    // pipelines (cancelling their in-flight requests) and subscribes fresh ones; takeUntilDestroyed()
    // does the same teardown when you leave the page. It needs no argument because the constructor
    // is an injection context.
    this.restart$
      .pipe(
        startWith(undefined),
        switchMap(() => merge(...this.laneModels.map((lane) => lane.run$))),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected send(): void {
    const request: LaneRequest = { id: this.nextId(), delayMs: this.nextDelay() };
    this.nextId.update((id) => id + 1);
    const outcomes = this.laneModels.map((lane) => `${lane.operator} ${STATUS_LABEL[lane.push(request)]}`);
    this.announcement.set(`Request #${request.id} (${request.delayMs} ms): ${outcomes.join(', ')}.`);
  }

  protected reset(): void {
    this.restart$.next();
    this.laneModels.forEach((lane) => lane.clear());
    this.nextId.set(1);
    this.epoch = null;
    this.announcement.set('Reset: requests in flight were cancelled and the lanes cleared.');
  }

  /** Milliseconds since the first click after a reset. Only called from click-driven code. */
  private elapsed(): number {
    const now = performance.now();
    this.epoch ??= now;
    return now - this.epoch;
  }

  private echo(operator: FlatteningOperator, request: LaneRequest): Observable<EchoResponse> {
    return this.http.get<EchoResponse>('/api/echo', {
      params: { value: `${operator} #${request.id}`, delay: request.delayMs },
      context: new HttpContext().set(SKIP_ACTIVITY_LOG, true).set(MAX_RETRIES, 0),
    });
  }
}
