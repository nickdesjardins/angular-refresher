import { Component, inject, input } from '@angular/core';
import { RootCounter, ScopedCounter } from '../injection/counters';
import { NearestCounter } from './nearest-counter';

/**
 * One panel = one ScopedCounter. Listing the service in `providers` gives every
 * <app-counter-panel> its own instance; the nested <app-nearest-counter> in the template finds the
 * panel's instance by walking up the element injector tree.
 */
@Component({
  selector: 'app-counter-panel',
  imports: [NearestCounter],
  providers: [ScopedCounter],
  template: `
    <div class="h-full rounded-xl border-2 border-violet-300 bg-white p-4">
      <h4 class="font-semibold text-slate-900">Panel {{ name() }}</h4>
      <p class="mt-0.5 font-mono text-xs text-slate-600">providers: [ScopedCounter]</p>

      <dl class="mt-3 space-y-2 text-sm">
        <div class="flex items-center justify-between gap-3">
          <dt class="text-slate-700">
            RootCounter <span class="font-mono font-semibold text-slate-900">#{{ root.id }}</span>
          </dt>
          <dd class="flex items-center gap-2">
            <span class="font-mono text-slate-900 tabular-nums">{{ root.count() }}</span>
            <button
              type="button"
              class="btn btn-secondary px-2.5 py-1 text-xs"
              (click)="root.increment('Panel ' + name())"
            >
              +1<span class="sr-only"> to RootCounter from panel {{ name() }}</span>
            </button>
          </dd>
        </div>
        <div class="flex items-center justify-between gap-3">
          <dt class="text-slate-700">
            ScopedCounter
            <span class="font-mono font-semibold text-slate-900">#{{ scoped.id }}</span>
          </dt>
          <dd class="flex items-center gap-2">
            <span class="font-mono text-slate-900 tabular-nums">{{ scoped.count() }}</span>
            <button
              type="button"
              class="btn btn-secondary px-2.5 py-1 text-xs"
              (click)="scoped.increment('Panel ' + name())"
            >
              +1<span class="sr-only"> to ScopedCounter from panel {{ name() }}</span>
            </button>
          </dd>
        </div>
      </dl>

      <app-nearest-counter class="mt-3" [where]="'Nested inside panel ' + name()" />
    </div>
  `,
  host: { class: 'block' },
})
export class CounterPanel {
  readonly name = input.required<string>();

  /** Not provided here, so resolution continues up to the root injector: the shared instance. */
  protected readonly root = inject(RootCounter);
  /** Found in this component's own `providers`: a fresh instance per panel. */
  protected readonly scoped = inject(ScopedCounter);
}
