import { signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, map, Subject, timer } from 'rxjs';
import { LAG_MS, ToSignalDemo } from './to-signal-demo';
import { ToObservableDemo } from './to-observable-demo';

/**
 * The rules the bridge section teaches, checked against the real functions, plus the two demos.
 * toSignal() and toObservable() need an injection context, which runInInjectionContext() provides.
 * Under fake timers, TestBed.tick() (effects + change detection) replaces `await whenStable()`.
 */
describe('toSignal() / toObservable() bridge', () => {
  const inContext = <T>(fn: () => T): T => TestBed.runInInjectionContext(fn);

  afterEach(() => vi.useRealTimers());

  describe('toSignal()', () => {
    it('requireSync reads a BehaviorSubject synchronously and follows every emission', () => {
      const count = new BehaviorSubject(1);
      const value = inContext(() => toSignal(count, { requireSync: true }));

      expect(value()).toBe(1);
      count.next(2);
      expect(value()).toBe(2); // no change detection needed: the signal is set inside next()
    });

    it('requireSync throws NG0601 when nothing is emitted synchronously', () => {
      expect(() => inContext(() => toSignal(new Subject<number>(), { requireSync: true }))).toThrowError(
        /NG0601/,
      );
    });

    it('holds initialValue until an asynchronous source emits', () => {
      vi.useFakeTimers();
      const value = inContext(() =>
        toSignal(timer(1000).pipe(map(() => 'loaded')), { initialValue: 'waiting' }),
      );

      expect(value()).toBe('waiting');
      vi.advanceTimersByTime(1000);
      expect(value()).toBe('loaded');
    });

    it('rethrows a stream error when the signal is read', () => {
      const source = new Subject<number>();
      const value = inContext(() => toSignal(source, { initialValue: 0 }));

      source.error(new Error('stream failed'));
      expect(() => value()).toThrowError('stream failed');
    });
  });

  describe('toObservable()', () => {
    it('emits asynchronously, and only the latest of several synchronous set() calls', () => {
      const value = signal(0);
      const received: number[] = [];
      inContext(() => toObservable(value)).subscribe((v) => received.push(v));

      expect(received).toEqual([]); // nothing yet: the effect hasn't run
      TestBed.tick();
      expect(received).toEqual([0]); // the current value first

      value.set(1);
      value.set(2);
      value.set(3);
      expect(received).toEqual([0]);
      TestBed.tick();
      expect(received).toEqual([0, 3]); // 1 and 2 were never emitted
    });
  });

  describe('ToSignalDemo', () => {
    it('updates the synchronous rows at once and the delayed row a second later', () => {
      vi.useFakeTimers();
      const fixture = TestBed.createComponent(ToSignalDemo);
      const el: HTMLElement = fixture.nativeElement;
      const cell = (name: string) => el.querySelector(`[data-testid="${name}"]`)?.textContent?.trim();
      TestBed.tick();

      expect([cell('sync'), cell('doubled'), cell('async'), cell('lagging')]).toEqual(['0', '0', '0', '0']);

      el.querySelector('button')?.click();
      el.querySelector('button')?.click();
      TestBed.tick();
      expect([cell('sync'), cell('doubled'), cell('async'), cell('lagging')]).toEqual(['2', '4', '2', '0']);
      expect(el.querySelector('[role="status"]')?.textContent).toContain('Count is 2.');

      vi.advanceTimersByTime(LAG_MS);
      TestBed.tick();
      expect(cell('lagging')).toBe('2');
    });
  });

  describe('ToObservableDemo', () => {
    it('logs three set() calls, then one emission after the click handler returned', () => {
      const fixture = TestBed.createComponent(ToObservableDemo);
      const el: HTMLElement = fixture.nativeElement;
      const lines = () => Array.from(el.querySelectorAll('li')).map((li) => li.textContent?.trim());
      TestBed.tick();

      expect(lines()).toEqual(['subscriber received 0']);
      expect(el.querySelector('[role="status"]')?.textContent?.trim()).toBe(''); // nothing announced on load

      el.querySelector('button')?.click();
      TestBed.tick();

      expect(lines()).toEqual([
        'subscriber received 0',
        'value.set(1)',
        'value.set(2)',
        'value.set(3)',
        'click handler returned',
        'subscriber received 3',
      ]);
      expect(el.querySelector('[role="status"]')?.textContent).toContain('received only 3');
    });
  });
});
