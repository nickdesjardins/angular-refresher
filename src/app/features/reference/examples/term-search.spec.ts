import { TestBed } from '@angular/core/testing';
import { SEARCH_DEBOUNCE_MS, TermSearch } from './term-search';

describe('TermSearch (fake timers)', () => {
  beforeEach(() => vi.useFakeTimers());
  // Always restore real timers, or the next spec file inherits a frozen clock.
  afterEach(() => vi.useRealTimers());

  it('searches only once typing has paused for 300 ms', () => {
    const fixture = TestBed.createComponent(TermSearch);
    const el: HTMLElement = fixture.nativeElement;
    const input = el.querySelector('input') as HTMLInputElement;
    const type = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
    };
    const results = () => Array.from(el.querySelectorAll('li'), (li) => li.textContent?.trim());

    type('sig');
    vi.advanceTimersByTime(200);
    type('signal'); // typing again restarts the 300 ms window
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1);
    // Rendering is scheduled with (fake) timers too, so render synchronously instead of
    // awaiting fixture.whenStable(), which would wait for a clock that never moves.
    TestBed.tick();
    expect(results()).toEqual([]);

    vi.advanceTimersByTime(1);
    TestBed.tick();
    expect(results()).toEqual(['signal()', 'linkedSignal()']);
  });
});

describe('TermSearch (real timers)', () => {
  it('can poll with vi.waitFor() until the debounced results appear', async () => {
    const fixture = TestBed.createComponent(TermSearch);
    const el: HTMLElement = fixture.nativeElement;
    const input = el.querySelector('input') as HTMLInputElement;

    input.value = 'resource';
    input.dispatchEvent(new Event('input'));

    // whenStable() only waits for work Angular tracks: rendering, HttpClient requests and other
    // pending tasks. The RxJS debounce timer is invisible to it, so it resolves too early.
    await fixture.whenStable();
    expect(el.querySelectorAll('li').length).toBe(0);

    // vi.waitFor() re-runs the callback every 50 ms (for up to 1 s) until it stops throwing.
    await vi.waitFor(() => {
      expect(el.querySelectorAll('li').length).toBe(2);
    });
  });
});
