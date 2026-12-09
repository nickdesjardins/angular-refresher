import { Service } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

/**
 * The pre-signals way to hold shared state: a BehaviorSubject behind a read-only Observable.
 * Plenty of existing code (and many libraries) still look like this, so the bridge demo reads it
 * from a signal-based component with toSignal(). New state is simpler as a signal: see the
 * "When you don't need RxJS" section.
 *
 * `autoProvided: false` + `providers: [CounterStore]` in the demo: each demo instance (and each
 * test) gets its own store starting at 0.
 */
@Service({ autoProvided: false })
export class CounterStore {
  private readonly count = new BehaviorSubject(0);

  /** Replays the current count to each new subscriber, synchronously, then every change. */
  readonly count$ = this.count.asObservable();

  increment(): void {
    this.count.next(this.count.value + 1);
  }
}
