import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { PointerTracker, THROTTLE_MS } from './pointer-tracker';

/**
 * The tracker subscribes in afterNextRender(), which TestBed.tick() runs. fromEvent() listeners
 * don't trigger rendering on their own (zoneless), so each test ticks before reading the DOM.
 * jsdom has no layout, so the pad's size is stubbed to 200 × 100 px.
 */
describe('PointerTracker (fromEvent + throttleTime + scan + takeUntilDestroyed)', () => {
  let fixture: ComponentFixture<PointerTracker>;
  let el: HTMLElement;
  let pad: HTMLElement;

  beforeEach(() => {
    vi.useFakeTimers(); // throttleTime() schedules its trailing emission with a timer
    fixture = TestBed.createComponent(PointerTracker);
    el = fixture.nativeElement;
    TestBed.tick();
    pad = el.querySelector('[role="application"]') as HTMLElement;
    vi.spyOn(pad, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 100));
  });

  afterEach(() => vi.useRealTimers());

  const readouts = () => Array.from(el.querySelectorAll('dd')).map((dd) => dd.textContent?.trim());
  const move = (clientX: number, clientY: number) =>
    pad.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY }));
  const press = (key: string) => {
    const event = new KeyboardEvent('keydown', { key, cancelable: true });
    pad.dispatchEvent(event);
    return event;
  };

  it('lets the first move through, throttles the burst, then emits the last position', () => {
    for (let i = 1; i <= 10; i++) {
      move(i * 18, 50);
    }
    TestBed.tick();
    // [position, raw pointermove events, positions let through]. The raw count is a plain
    // variable published with each throttled update, so it too shows the leading value for now.
    expect(readouts()).toEqual(['9% × 50%', '1', '1']);

    vi.advanceTimersByTime(THROTTLE_MS); // trailing: the final position is never lost
    TestBed.tick();
    expect(readouts()).toEqual(['90% × 50%', '10', '2']);
  });

  it('moves with the arrow keys (5% per press, clamped) and leaves other keys alone', () => {
    expect(press('ArrowRight').defaultPrevented).toBe(true); // the page doesn't scroll
    press('ArrowUp');
    TestBed.tick();
    expect(readouts()[0]).toBe('55% × 45%');

    for (let i = 0; i < 20; i++) {
      press('ArrowLeft');
    }
    TestBed.tick();
    expect(readouts()[0]).toBe('0% × 45%');

    expect(press('a').defaultPrevented).toBe(false);
  });

  it('announces arrow-key moves to screen readers, but not pointer moves', () => {
    const announcement = () => el.querySelector('[role="status"]')?.textContent?.trim();
    expect(announcement()).toBe(''); // the live region exists before its first update

    press('ArrowRight');
    TestBed.tick();
    expect(announcement()).toBe('Marker at 55% from the left, 50% from the top.');

    move(40, 50);
    TestBed.tick();
    expect(announcement()).toBe('');
  });

  it('removes its DOM listeners and logs when the component is destroyed', () => {
    const removed = vi.spyOn(pad, 'removeEventListener');

    fixture.destroy();

    const types = removed.mock.calls.map(([type]) => type);
    expect(types).toContain('pointermove');
    expect(types).toContain('keydown');
    const log = TestBed.inject(ActivityLog).entries();
    expect(log.at(-1)?.message).toContain('Pointer tracker destroyed');
    expect(log.at(-1)?.source).toBe('rxjs');
  });
});
