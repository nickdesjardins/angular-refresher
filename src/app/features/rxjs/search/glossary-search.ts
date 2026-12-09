import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import {
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  merge,
  Observable,
  of,
  startWith,
  Subject,
  switchMap,
  tap,
} from 'rxjs';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { GlossaryEntry } from '../../../core/http/api-models';
import { describeHttpError } from '../shared/http-error';

export const SEARCH_DEBOUNCE_MS = 300;
export const MIN_QUERY_LENGTH = 2;

/**
 * Every state of the typeahead as ONE discriminated union, emitted by the stream itself. Separate
 * `loading` / `error` / `results` fields could disagree (old results under a new query); a
 * union cannot.
 */
export type SearchState =
  | { readonly kind: 'idle'; readonly term: string }
  | { readonly kind: 'loading'; readonly term: string }
  | { readonly kind: 'results'; readonly term: string; readonly results: readonly GlossaryEntry[] }
  | { readonly kind: 'empty'; readonly term: string }
  | { readonly kind: 'error'; readonly term: string; readonly message: string };

const INITIAL_STATE: SearchState = { kind: 'idle', term: '' };

/**
 * The typeahead's stream logic, kept out of the component so it can be unit tested with fake
 * timers and HttpTestingController (see glossary-search.spec.ts).
 *
 *   query signal → toObservable() → trim → debounceTime(300) → distinctUntilChanged()
 *     → switchMap(term → HTTP request, with its own catchError) → toSignal()
 *
 * `@Service({ autoProvided: false })` makes it component-scoped instead of a root singleton: the
 * typeahead lists it in its own `providers`, so each typeahead gets a fresh instance whose
 * subscriptions end when that component is destroyed.
 */
@Service({ autoProvided: false })
export class GlossarySearch {
  private readonly http = inject(HttpClient);
  private readonly log = inject(ActivityLog);

  /** What the user typed: plain local state, so a signal (no BehaviorSubject needed). */
  readonly query = signal('');

  /** "Retry" re-sends the failed term. Merged in AFTER distinctUntilChanged(), which would drop it. */
  private readonly retries = new Subject<string>();

  private readonly terms$ = merge(
    // toObservable() emits from an effect: after the signal settles, and only its latest value.
    toObservable(this.query).pipe(
      map((query) => query.trim()),
      debounceTime(SEARCH_DEBOUNCE_MS), // wait for a pause in typing
      distinctUntilChanged(), // typing "sign" then back to "sig" within 300 ms sends nothing new
      tap((term) => {
        if (term) {
          this.log.add('rxjs', `Debounced search term "${term}" → switchMap()`);
        }
      }),
    ),
    this.retries.pipe(tap((term) => this.log.add('rxjs', `Retry "${term}" → switchMap()`))),
  );

  /**
   * switchMap(): each new term UNSUBSCRIBES from the previous request, and HttpClient aborts it
   * (the logging interceptor prints "cancelled" in the activity log).
   * toSignal(): subscribes right away and unsubscribes when the injector that created this
   * service is destroyed, so there is no manual unsubscribe().
   */
  readonly state = toSignal(this.terms$.pipe(switchMap((term) => this.search(term))), {
    initialValue: INITIAL_STATE,
  });

  /** True while debounceTime() is still holding back what the user typed. */
  readonly debouncing = computed(() => this.query().trim() !== this.state().term);

  retry(): void {
    const state = this.state();
    if (state.kind === 'error') {
      this.retries.next(state.term);
    }
  }

  private search(term: string): Observable<SearchState> {
    // Branch instead of filter()-ing short terms out: clearing the box must still reach
    // switchMap, so the request in flight is cancelled and the UI goes back to idle.
    if (term.length < MIN_QUERY_LENGTH) {
      return of<SearchState>({ kind: 'idle', term });
    }
    return this.http.get<GlossaryEntry[]>('/api/glossary', { params: { q: term } }).pipe(
      map(
        (results): SearchState =>
          results.length > 0 ? { kind: 'results', term, results } : { kind: 'empty', term },
      ),
      // catchError INSIDE switchMap ends only this request. At the end of the outer pipe it
      // would replace the whole search stream, and searching would stop after one failure.
      catchError((error: unknown) =>
        of<SearchState>({ kind: 'error', term, message: describeHttpError(error) }),
      ),
      startWith<SearchState>({ kind: 'loading', term }),
    );
  }
}
