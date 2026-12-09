import { AsyncPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { delay } from 'rxjs';
import { CounterStore } from './counter-store';

export const LAG_MS = 1000;

/**
 * One BehaviorSubject, read four ways. Each row shows what its expression evaluates to now.
 */
@Component({
  selector: 'app-to-signal-demo',
  imports: [AsyncPipe],
  providers: [CounterStore],
  template: `
    <button type="button" class="btn btn-primary" (click)="store.increment()">Increment: count.next()</button>
    <p role="status" class="sr-only">Count is {{ count() }}.</p>

    <!-- min-w-0 on each dt: a flex item can't shrink below its longest code token without it. -->
    <dl class="mt-4 space-y-2 text-sm">
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-slate-50 px-3 py-2">
        <dt class="min-w-0"><code class="code-inline">toSignal(count$, &#123; requireSync: true &#125;)</code></dt>
        <dd class="font-mono text-base font-semibold text-slate-900" data-testid="sync">{{ count() }}</dd>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-slate-50 px-3 py-2">
        <dt class="min-w-0"><code class="code-inline">computed(() =&gt; count() * 2)</code></dt>
        <dd class="font-mono text-base font-semibold text-slate-900" data-testid="doubled">{{ doubled() }}</dd>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-slate-50 px-3 py-2">
        <dt class="min-w-0"><code class="code-inline">count$ | async</code></dt>
        <dd class="font-mono text-base font-semibold text-slate-900" data-testid="async">{{ count$ | async }}</dd>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-slate-50 px-3 py-2">
        <dt class="min-w-0">
          <code class="code-inline">toSignal(count$.pipe(delay({{ lagMs }})), &#123; initialValue: 0 &#125;)</code>
        </dt>
        <dd class="font-mono text-base font-semibold text-slate-900" data-testid="lagging">{{ lagging() }}</dd>
      </div>
    </dl>
    <p class="mt-3 text-sm text-slate-700">
      The last row trails by a second: delay() makes the stream asynchronous, so the signal needs an
      initialValue to show before the first value arrives.
    </p>
  `,
  host: { class: 'block' },
})
export class ToSignalDemo {
  protected readonly store = inject(CounterStore);
  protected readonly lagMs = LAG_MS;

  /** For the async pipe row: the same Observable, subscribed by the template instead. */
  protected readonly count$ = this.store.count$;

  /**
   * A BehaviorSubject emits synchronously on subscribe, so requireSync is safe and the type is
   * Signal<number>, with no `undefined` to handle. On a source that doesn't emit synchronously
   * it would throw NG0601 right here.
   */
  protected readonly count = toSignal(this.store.count$, { requireSync: true });

  /** Once it's a signal, the RxJS state joins computed() like any other signal. */
  protected readonly doubled = computed(() => this.count() * 2);

  /** Asynchronous source: initialValue fills the gap (without it the type would be number | undefined). */
  protected readonly lagging = toSignal(this.store.count$.pipe(delay(LAG_MS)), { initialValue: 0 });
}
