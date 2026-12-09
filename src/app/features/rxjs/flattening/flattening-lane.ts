import { computed, signal } from '@angular/core';
import {
  catchError,
  concatMap,
  defer,
  EMPTY,
  exhaustMap,
  finalize,
  mergeMap,
  Observable,
  OperatorFunction,
  Subject,
  switchMap,
  tap,
} from 'rxjs';

export type FlatteningOperator = 'switchMap' | 'mergeMap' | 'concatMap' | 'exhaustMap';

export const FLATTENING_OPERATORS: readonly FlatteningOperator[] = [
  'switchMap',
  'mergeMap',
  'concatMap',
  'exhaustMap',
];

/**
 * - `queued`: concatMap is still busy with an earlier request; this one waits its turn.
 * - `ignored`: exhaustMap was busy, so it dropped this request for good.
 * - `running`: the inner Observable is subscribed (the HTTP request is in flight).
 * - `completed`: the response arrived.
 * - `cancelled`: unsubscribed before it finished (switchMap moved on, or the lane was reset).
 * - `failed`: the request errored; an inner catchError keeps the lane alive.
 */
export type LaneStatus = 'queued' | 'ignored' | 'running' | 'completed' | 'cancelled' | 'failed';

/** One click on "Send request": the same request is offered to every lane. */
export interface LaneRequest {
  readonly id: number;
  readonly delayMs: number;
}

export interface LaneEntry extends LaneRequest {
  readonly status: LaneStatus;
  /** Times in ms on the lane clock (see the `now` constructor parameter). */
  readonly sentAt: number;
  readonly startedAt: number | null;
  readonly endedAt: number | null;
}

/** Performs the request. Unsubscribing from the returned Observable must cancel it (HttpClient does). */
export type LaneSend = (request: LaneRequest) => Observable<unknown>;

type Flatten = (project: (request: LaneRequest) => Observable<unknown>) => OperatorFunction<LaneRequest, unknown>;

/** The only line that differs between the four lanes. */
const FLATTEN: Readonly<Record<FlatteningOperator, Flatten>> = {
  switchMap: (project) => switchMap(project),
  mergeMap: (project) => mergeMap(project),
  concatMap: (project) => concatMap(project),
  exhaustMap: (project) => exhaustMap(project),
};

/**
 * One lane of the flattening-operator playground: a stream of requests flattened by ONE operator,
 * with every request's fate recorded in a signal.
 *
 * Deliberately framework-light: no DI, no HttpClient. The request function and the clock are
 * passed in, so the spec drives it with `timer()` and Vitest fake timers instead of real HTTP.
 * Signals work outside components; only effects and `toSignal()` need an injection context.
 */
export class FlatteningLane {
  private readonly requests = new Subject<LaneRequest>();
  private readonly _entries = signal<readonly LaneEntry[]>([]);

  /** Every request offered to this lane, oldest first. */
  readonly entries = this._entries.asReadonly();

  /** Ids of completed requests in the order their responses ARRIVED (mergeMap can reorder them). */
  readonly arrivalOrder = computed(() =>
    this._entries()
      .filter((entry) => entry.status === 'completed')
      // filter() returned a new array, so sorting it in place doesn't touch the signal's value.
      .sort((a, b) => (a.endedAt ?? 0) - (b.endedAt ?? 0))
      .map((entry) => entry.id),
  );

  /**
   * The lane's pipeline. It is cold: nothing happens until something subscribes, and unsubscribing
   * tears down whatever is in flight (each running request ends up `cancelled`).
   * `push()` expects this to be subscribed.
   */
  readonly run$: Observable<unknown>;

  constructor(
    readonly operator: FlatteningOperator,
    send: LaneSend,
    private readonly now: () => number,
  ) {
    this.run$ = this.requests.pipe(FLATTEN[operator]((request) => this.track(request, send)));
  }

  /** Offers a request to the lane and returns what the operator did with it straight away. */
  push(request: LaneRequest): LaneStatus {
    this._entries.update((entries) => [
      ...entries,
      { ...request, status: 'queued', sentAt: this.now(), startedAt: null, endedAt: null },
    ]);

    // All four operators decide synchronously inside next(): switchMap and mergeMap subscribe to
    // the new request at once; concatMap and exhaustMap do too, unless a request is already running.
    this.requests.next(request);

    // Still not started? concatMap buffered it (it runs later, so `queued` is right) and
    // exhaustMap dropped it (it never runs).
    const status = this.statusOf(request.id);
    if (status === 'queued' && this.operator === 'exhaustMap') {
      this.patch(request.id, { status: 'ignored', endedAt: this.now() });
      return 'ignored';
    }
    return status;
  }

  clear(): void {
    this._entries.set([]);
  }

  /** Wraps one request so the lane sees when it starts, finishes, fails or is unsubscribed. */
  private track(request: LaneRequest, send: LaneSend): Observable<unknown> {
    // defer(): the callback runs when the operator SUBSCRIBES, which for a queued concatMap
    // request is later than the click.
    return defer(() => {
      let settled = false;
      this.patch(request.id, { status: 'running', startedAt: this.now() });
      return send(request).pipe(
        tap({
          complete: () => {
            settled = true;
            this.patch(request.id, { status: 'completed', endedAt: this.now() });
          },
          error: () => {
            settled = true;
            this.patch(request.id, { status: 'failed', endedAt: this.now() });
          },
        }),
        // Inside the flattening operator, so one failed request doesn't error (and end) the lane.
        catchError(() => EMPTY),
        // finalize() also runs on unsubscribe: if the request never settled, it was cancelled.
        finalize(() => {
          if (!settled) {
            this.patch(request.id, { status: 'cancelled', endedAt: this.now() });
          }
        }),
      );
    });
  }

  private statusOf(id: number): LaneStatus {
    return this._entries().find((entry) => entry.id === id)?.status ?? 'queued';
  }

  private patch(id: number, changes: Partial<Pick<LaneEntry, 'status' | 'startedAt' | 'endedAt'>>): void {
    this._entries.update((entries) =>
      entries.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)),
    );
  }
}
