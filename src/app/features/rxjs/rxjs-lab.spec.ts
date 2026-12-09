import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActivityLog, LogSource } from '../../core/activity-log/activity-log';
import { authTokenInterceptor } from '../../core/http/auth-token-interceptor';
import { fakeBackendInterceptor } from '../../core/http/fake-backend-interceptor';
import { HttpLabSettings } from '../../core/http/http-lab-settings';
import { loggingInterceptor } from '../../core/http/logging-interceptor';
import { retryInterceptor } from '../../core/http/retry-interceptor';
import { unauthorizedInterceptor } from '../../core/http/unauthorized-interceptor';
import { RxjsLab } from './rxjs-lab';

/**
 * The whole page against the app's REAL HTTP stack: the same interceptor chain as app.config.ts,
 * ending in the in-memory fake backend. No HttpTestingController here; fake timers drive the
 * debounce, the simulated latency and the retry delay instead.
 */
describe('RxjsLab (whole page, real interceptor chain)', () => {
  let el: HTMLElement;
  let log: ActivityLog;
  let settings: HttpLabSettings;
  let consoleError: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Angular reports runtime problems (dev-mode checks, errors in listeners or teardown) through
    // console.error rather than by failing the test, so every test asserts there were none.
    consoleError = vi.spyOn(console, 'error');
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [RxjsLab],
      providers: [
        provideRouter([]),
        provideHttpClient(
          withInterceptors([
            authTokenInterceptor,
            loggingInterceptor,
            unauthorizedInterceptor,
            retryInterceptor,
            fakeBackendInterceptor,
          ]),
        ),
      ],
    });
    settings = TestBed.inject(HttpLabSettings);
    settings.latencyMs.set(0);
    log = TestBed.inject(ActivityLog);
    el = TestBed.createComponent(RxjsLab).nativeElement;
    TestBed.tick();
  });

  afterEach(() => {
    // Restore first, assert last: a failing expect() must not leave fake timers or the spy behind,
    // nor skip the TestBed teardown (a throwing afterEach skips the outer hooks, including the CLI
    // setup file's TestBed teardown).
    vi.useRealTimers();
    const calls = consoleError.mock.calls.slice(); // copy: mockRestore() clears the recorded calls
    consoleError.mockRestore();
    TestBed.resetTestingModule();
    expect(calls).toEqual([]);
  });

  /** Moves the fake clock by exactly `ms` (flushing promises on the way), then renders. */
  async function advance(ms: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    TestBed.tick();
  }

  /**
   * Runs every pending timer (debounce, simulated latency, retry delay) until the page is quiet.
   * Needed rather than advance(0) because a 0 ms timer created inside another timer's callback
   * is due 1 ms later under fake timers (as in Node). Several rounds, because effects run by
   * TestBed.tick() can start new work (a settled debounced() value starts an httpResource request).
   */
  async function finish(): Promise<void> {
    for (let round = 0; round < 3; round++) {
      await vi.runAllTimersAsync();
      TestBed.tick();
    }
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    TestBed.tick(); // runs toObservable()'s effect, which starts the debounce timer
  }

  const within = (selector: string) => el.querySelector(selector) as HTMLElement;
  const buttonIn = (host: HTMLElement, label: string) =>
    Array.from(host.querySelectorAll('button')).find((b) => b.textContent?.includes(label)) as HTMLButtonElement;
  const messages = (source: LogSource) =>
    log
      .entries()
      .filter((entry) => entry.source === source)
      .map((entry) => entry.message);

  describe('page structure', () => {
    it('has one h1, never skips a heading level, and sends no request on load', () => {
      const headings = Array.from(el.querySelectorAll('h1, h2, h3, h4, h5, h6'));
      expect(headings[0].tagName).toBe('H1');
      expect(headings[0].textContent).toContain('RxJS Interop & Async Data');
      expect(headings.filter((h) => h.tagName === 'H1')).toHaveLength(1);

      let previous = 1;
      for (const heading of headings) {
        const level = Number(heading.tagName[1]);
        expect(level, `"${heading.textContent?.trim()}" skips a level`).toBeLessThanOrEqual(previous + 1);
        previous = level;
      }

      expect(log.entries().filter((entry) => ['http', 'server', 'rxjs'].includes(entry.source))).toEqual([]);
    });

    it('wires labels and ARIA references to unique, existing ids', () => {
      const ids = Array.from(el.querySelectorAll('[id]')).map((node) => node.id);
      expect(new Set(ids).size).toBe(ids.length);

      const attributes = ['aria-labelledby', 'aria-describedby', 'aria-controls', 'for'];
      for (const node of Array.from(el.querySelectorAll(attributes.map((a) => `[${a}]`).join(', ')))) {
        for (const attribute of attributes) {
          for (const id of (node.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)) {
            expect(document.getElementById(id), `${attribute}="${id}"`).not.toBeNull();
          }
        }
      }

      for (const control of Array.from(el.querySelectorAll<HTMLElement>('input, select'))) {
        expect(el.querySelector(`label[for="${control.id}"]`), control.outerHTML).not.toBeNull();
      }
    });

    it('uses type="button" on every button', () => {
      const buttons = Array.from(el.querySelectorAll('button'));
      expect(buttons.length).toBeGreaterThan(10);
      for (const button of buttons) {
        expect(button.getAttribute('type'), button.textContent?.trim()).toBe('button');
      }
    });
  });

  describe('RxJS typeahead', () => {
    let typeahead: HTMLElement;
    let input: HTMLInputElement;
    const status = () => typeahead.querySelector('[role="status"]')?.textContent?.trim();

    beforeEach(() => {
      typeahead = within('app-glossary-typeahead');
      input = typeahead.querySelector('input') as HTMLInputElement;
    });

    it('shows results for a term once the 300 ms debounce has passed', async () => {
      type(input, 'signal');
      await advance(299);
      expect(messages('http')).toEqual([]);

      await advance(1);
      expect(status()).toBe('Searching for “signal”…');
      expect(messages('http')).toEqual([expect.stringContaining('GET /api/glossary?q=signal')]);

      await finish();
      expect(status()).toMatch(/\d+ results? for “signal”\./);
      expect(typeahead.querySelectorAll('app-glossary-list li').length).toBeGreaterThan(0);
    });

    it('cancels the request in flight when a newer term arrives (visible in the log)', async () => {
      settings.latencyMs.set(600);
      type(input, 'sig');
      await advance(300); // "sig" is requested; the server takes 600 ms
      type(input, 'signal');
      await advance(300); // "signal" arrives first: switchMap unsubscribes from "sig"

      expect(messages('http').some((message) => /⨯ #\d+ cancelled/.test(message))).toBe(true);
      await finish();
      expect(status()).toMatch(/results? for “signal”\./);
    });

    it('survives a server error: "boom" fails after one retry, then the next term works', async () => {
      type(input, 'boom');
      await finish(); // debounce → request → 500 → the retry interceptor tries once more → 500

      expect(status()).toBe('Search for “boom” failed.');
      expect(typeahead.textContent).toContain('HTTP 500');
      expect(messages('http').some((message) => message.startsWith('↻ Retry 1/1'))).toBe(true);
      expect(buttonIn(typeahead, 'Retry “boom”')).toBeTruthy();

      type(input, 'resource');
      await finish();
      expect(status()).toMatch(/results? for “resource”\./);
    });

    it('treats an empty response as "no matches", not as an error', async () => {
      type(input, 'zzz');
      await finish();
      expect(status()).toBe('No matches for “zzz”.');
    });
  });

  describe('signals-only search (debounced + httpResource)', () => {
    it('loads results, reports errors, and keeps focus in the box after Retry', async () => {
      const search = within('app-debounced-search');
      const input = search.querySelector('input') as HTMLInputElement;
      const status = () => search.querySelector('[role="status"]')?.textContent?.trim();

      type(input, 'boom');
      await finish(); // debounced() settles → httpResource sends → 500 → retry → 500
      expect(status()).toBe('Search for “boom” failed.');

      const retry = buttonIn(search, 'Retry');
      retry.focus();
      retry.click();
      TestBed.tick();
      expect(document.activeElement).toBe(input);
      expect(status()).toBe('Searching for “boom”…'); // reloading
      await finish();
      expect(status()).toBe('Search for “boom” failed.');

      type(input, 'signal');
      await finish();
      expect(status()).toMatch(/results? for “signal”\./);
    });
  });

  describe('flattening playground', () => {
    it('gives the same three clicks four different outcomes', async () => {
      const playground = within('app-flattening-playground');
      const send = buttonIn(playground, 'Send request');
      send.click();
      send.click();
      send.click();
      TestBed.tick();

      expect(playground.querySelector('[role="status"]')?.textContent).toContain(
        'switchMap in flight, mergeMap in flight, concatMap queued, exhaustMap ignored',
      );

      await advance(2400); // 1200 + 400 + 800 ms: long enough for concatMap's queue
      const arrivals = Array.from(playground.querySelectorAll('h4')).map((h4) => {
        const lane = h4.parentElement as HTMLElement;
        return `${h4.textContent?.trim()} ${lane.querySelector('p:last-child span')?.textContent?.trim()}`;
      });
      expect(arrivals).toEqual([
        'switchMap() #3',
        'mergeMap() #2 → #3 → #1',
        'concatMap() #1 → #2 → #3',
        'exhaustMap() #1',
      ]);
    });
  });

  describe('event streams', () => {
    it('ends the tracker subscription on destroy and starts a new one on create', () => {
      const section = within('app-events-section');
      const toggle = buttonIn(section, 'Destroy the tracker');

      toggle.click();
      TestBed.tick();
      expect(section.querySelector('app-pointer-tracker')).toBeNull();
      expect(messages('rxjs').at(-1)).toContain('Pointer tracker destroyed');
      expect(toggle.textContent).toContain('Create the tracker again');

      toggle.click();
      TestBed.tick();
      expect(section.querySelector('app-pointer-tracker')).not.toBeNull();
    });
  });

  describe('resources', () => {
    it('loads a feature with httpResource() through the interceptors', async () => {
      const card = within('app-feature-card');
      const select = card.querySelector('select') as HTMLSelectElement;
      select.value = 'signals';
      select.dispatchEvent(new Event('change'));
      TestBed.tick();
      await finish();

      expect(card.querySelector('app-resource-state dd span')?.textContent?.trim()).toBe('resolved');
      expect(messages('http').some((message) => message.includes('GET /api/features/signals'))).toBe(true);
    });

    it('resource(): a new params value aborts the previous load, which cancels its HTTP request', async () => {
      settings.latencyMs.set(600);
      const card = within('app-feature-filter-card');
      const input = card.querySelector('input') as HTMLInputElement;
      for (const value of ['s', 'si', 'sig']) {
        type(input, value);
        await advance(100); // faster than the 600 ms server: each load is still in flight
      }

      const cancelled = messages('http').filter((message) => /⨯ #\d+ cancelled/.test(message));
      expect(cancelled).toHaveLength(2);
      await finish();
      expect(card.querySelector('app-resource-state dd span')?.textContent?.trim()).toBe('resolved');
      expect(card.querySelectorAll('li').length).toBeGreaterThan(0);
    });

    it('shows the rxResource() error state for the "boom" package', async () => {
      const card = within('app-glossary-card');
      const select = card.querySelector('select') as HTMLSelectElement;
      select.value = 'boom';
      select.dispatchEvent(new Event('change'));
      TestBed.tick();
      await finish(); // 500, retry, 500

      expect(card.querySelector('app-resource-state dd span')?.textContent?.trim()).toBe('error');
      expect(card.textContent).toContain('HTTP 500');
    });
  });
});
