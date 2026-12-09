import { HttpRequest, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { GlossaryEntry } from '../../../core/http/api-models';
import { GlossarySearch } from './glossary-search';

const ENTRY: GlossaryEntry = {
  id: 'signal',
  name: 'signal()',
  kind: 'function',
  pkg: '@angular/core',
  summary: 'Creates a writable signal that holds a value.',
};

/**
 * Stream tests with fake timers + HttpTestingController.
 *
 * - The service is `autoProvided: false`, so the test lists it in `providers`.
 * - `provideHttpClientTesting()` swaps the real backend for a controller that records requests;
 *   nothing is answered until the test calls `flush()`. (No interceptors here, so no retries.)
 * - `toObservable()` emits from an effect: after `query.set(...)`, `TestBed.tick()` runs pending
 *   effects. Then `vi.advanceTimersByTime()` drives debounceTime(). `fixture.whenStable()` is
 *   avoided on purpose: with fake timers, the zoneless scheduler's own timers are frozen too.
 */
describe('GlossarySearch', () => {
  let search: GlossarySearch;
  let http: HttpTestingController;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      providers: [GlossarySearch, provideHttpClient(), provideHttpClientTesting()],
    });
    search = TestBed.inject(GlossarySearch);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Real timers first: if verify() throws, the fake clock must not leak into later tests.
    vi.useRealTimers();
    http.verify();
  });

  function type(text: string): void {
    search.query.set(text);
    TestBed.tick();
  }

  function glossaryRequest(q: string): (req: HttpRequest<unknown>) => boolean {
    return (req) => req.url === '/api/glossary' && req.params.get('q') === q;
  }

  it('sends nothing until the user pauses for 300 ms (debounceTime)', () => {
    type('sig');
    vi.advanceTimersByTime(299);

    http.expectNone(glossaryRequest('sig'));
    expect(search.state()).toEqual({ kind: 'idle', term: '' });
    expect(search.debouncing()).toBe(true);

    vi.advanceTimersByTime(1);
    const request = http.expectOne(glossaryRequest('sig'));
    expect(search.state()).toEqual({ kind: 'loading', term: 'sig' });
    expect(search.debouncing()).toBe(false);

    request.flush([ENTRY]);
    expect(search.state()).toEqual({ kind: 'results', term: 'sig', results: [ENTRY] });
  });

  it('does not repeat a search when typing ends on the same term (distinctUntilChanged)', () => {
    type('sig');
    vi.advanceTimersByTime(300);
    http.expectOne(glossaryRequest('sig')).flush([ENTRY]);

    type('sign');
    vi.advanceTimersByTime(100);
    type('sig');
    vi.advanceTimersByTime(300);

    http.expectNone(glossaryRequest('sig'));
    http.expectNone(glossaryRequest('sign'));
  });

  it('cancels the stale request when a newer term arrives (switchMap)', () => {
    type('sig');
    vi.advanceTimersByTime(300);
    const stale = http.expectOne(glossaryRequest('sig'));

    type('signal');
    vi.advanceTimersByTime(300);
    const latest = http.expectOne(glossaryRequest('signal'));

    expect(stale.cancelled).toBe(true);
    expect(latest.cancelled).toBe(false);

    latest.flush([]);
    expect(search.state()).toEqual({ kind: 'empty', term: 'signal' });
  });

  it('survives an error: retry() re-sends at once, and later terms still search', () => {
    type('boom');
    vi.advanceTimersByTime(300);
    // TestRequest.flush() insists on a statusText with a custom status (the app never reads it).
    http
      .expectOne(glossaryRequest('boom'))
      .flush({ message: 'Simulated search failure.' }, { status: 500, statusText: 'Server Error' });

    expect(search.state()).toEqual({
      kind: 'error',
      term: 'boom',
      message: 'HTTP 500: Simulated search failure.',
    });

    search.retry(); // bypasses debounceTime and distinctUntilChanged
    http.expectOne(glossaryRequest('boom')).flush([ENTRY]);
    expect(search.state()).toMatchObject({ kind: 'results', term: 'boom' });

    type('effect');
    vi.advanceTimersByTime(300);
    http.expectOne(glossaryRequest('effect')).flush([ENTRY]);
    expect(search.state()).toMatchObject({ kind: 'results', term: 'effect' });
  });

  it('returns to idle and cancels the request in flight when the query gets too short', () => {
    type('sig');
    vi.advanceTimersByTime(300);
    const pending = http.expectOne(glossaryRequest('sig'));

    type('s');
    vi.advanceTimersByTime(300);

    expect(pending.cancelled).toBe(true);
    expect(search.state()).toEqual({ kind: 'idle', term: 's' });
  });
});
