import { TestBed } from '@angular/core/testing';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { PROBE_DELAY_MS, ProbeMode, TimerProbe } from './timer-probe';

/**
 * Zoneless change detection, proven with fake timers.
 *
 * Gotcha: the zoneless scheduler itself uses setTimeout, so `await fixture.whenStable()` never
 * settles while fake timers are installed. Render once with real timers, then switch to fake timers
 * and let `vi.advanceTimersByTimeAsync()` run both the demo's timer and Angular's scheduler.
 */
describe('TimerProbe (zoneless change detection)', () => {
  async function setup(mode: ProbeMode) {
    const fixture = TestBed.createComponent(TimerProbe);
    fixture.componentRef.setInput('mode', mode);
    await fixture.whenStable(); // first render, real timers
    vi.useFakeTimers();

    const el: HTMLElement = fixture.nativeElement;
    const shownCount = () => el.querySelector('output')?.textContent?.trim().split(/\s+/).pop();
    const click = (label: string) =>
      Array.from(el.querySelectorAll('button'))
        .find((button) => button.textContent?.includes(label))
        ?.click();
    // A timer scheduled during a fake tick fires 1 ms later, hence the small extra step.
    const advance = async (ms: number) => {
      await vi.advanceTimersByTimeAsync(ms);
      await vi.advanceTimersByTimeAsync(20);
    };
    return { fixture, shownCount, click, advance };
  }

  afterEach(() => vi.useRealTimers());

  it('plain field: the timer changes the value, but the view is not re-rendered', async () => {
    const { shownCount, click, advance } = await setup('plain');

    click('Start');
    await advance(PROBE_DELAY_MS);

    expect(shownCount()).toBe('0'); // stale: nothing told Angular
    const log = TestBed.inject(ActivityLog).entries();
    expect(log.at(-1)?.message).toContain('fieldCount = 1');

    click('Refresh'); // a template event marks the view for check
    await advance(0);
    expect(shownCount()).toBe('1');
  });

  it('signal: the same timer re-renders the view', async () => {
    const { shownCount, click, advance } = await setup('signal');

    click('Start');
    await advance(PROBE_DELAY_MS);

    expect(shownCount()).toBe('1');
  });

  it('markForCheck(): a plain field plus an explicit notification re-renders the view', async () => {
    const { shownCount, click, advance } = await setup('mark-for-check');

    click('Start');
    await advance(PROBE_DELAY_MS);

    expect(shownCount()).toBe('1');
  });

  it('does nothing before the delay has elapsed', async () => {
    const { shownCount, click, advance } = await setup('signal');

    click('Start');
    await advance(PROBE_DELAY_MS - 100);

    expect(shownCount()).toBe('0');
  });

  it('cancels pending timers when destroyed', async () => {
    const { fixture, click } = await setup('signal');
    const log = TestBed.inject(ActivityLog);

    click('Start');
    fixture.destroy();
    await vi.advanceTimersByTimeAsync(PROBE_DELAY_MS * 2);

    expect(log.entries()).toEqual([]);
  });
});
