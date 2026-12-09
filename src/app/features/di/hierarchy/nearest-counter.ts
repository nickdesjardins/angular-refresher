import { Component, input } from '@angular/core';
import { injectCounter } from '../injection/counters';

/**
 * Shows whichever counter `injectCounter()` resolves from THIS component's position in the tree:
 * inside a CounterPanel it finds that panel's ScopedCounter, anywhere else the RootCounter.
 * Same class, different answers: that is hierarchical injection.
 */
@Component({
  selector: 'app-nearest-counter',
  template: `
    <div class="rounded-lg border border-dashed border-slate-500 bg-slate-50 p-3 text-sm">
      <p class="font-medium text-slate-900">{{ where() }}</p>
      <p class="mt-1 text-slate-700">
        <code class="code-inline">injectCounter()</code> resolved
        <strong class="font-mono text-slate-900">{{ counter.kind }} #{{ counter.id }}</strong>, count
        <span class="font-mono text-slate-900 tabular-nums">{{ counter.count() }}</span>
      </p>
      <button
        type="button"
        class="btn btn-secondary mt-2 px-2.5 py-1 text-xs"
        (click)="counter.increment(where())"
      >
        +1<span class="sr-only"> to {{ counter.kind }} #{{ counter.id }} from: {{ where() }}</span>
      </button>
    </div>
  `,
  host: { class: 'block' },
})
export class NearestCounter {
  /** Describes where this instance sits, e.g. "Nested inside panel A". */
  readonly where = input.required<string>();

  /** Resolved once, in a field initializer (an injection context). */
  protected readonly counter = injectCounter();
}
