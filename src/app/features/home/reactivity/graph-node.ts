import { Component, computed, input } from '@angular/core';

export type GraphNodeKind = 'signal' | 'computed' | 'template' | 'effect';

const KIND_TEXT: Record<GraphNodeKind, { readonly kind: string; readonly yes: string; readonly no: string }> = {
  signal: { kind: 'signal()', yes: 'changed', no: 'unchanged' },
  computed: { kind: 'computed()', yes: 'recomputed', no: 'not recomputed' },
  template: { kind: 'template', yes: 'DOM updated', no: 'no DOM change' },
  effect: { kind: 'effect()', yes: 'ran', no: 'did not run' },
};

/**
 * One node of the reactive-graph diagram. Purely presentational: everything arrives through
 * signal inputs, so the parent stays the single owner of the state.
 * THEN: decorated input fields, read as plain properties instead of being called.
 */
@Component({
  selector: 'app-graph-node',
  template: `
    <div
      class="h-full rounded-lg border-2 p-3 transition-colors"
      [class]="updated() ? 'border-emerald-600 bg-emerald-50' : 'border-slate-300 bg-white'"
    >
      <div class="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <p class="font-mono text-sm font-semibold text-slate-900">
          {{ name() }} <span class="font-normal text-slate-600">· {{ text().kind }}</span>
        </p>
        @if (updated() !== null) {
          <span
            class="rounded-full px-2 py-0.5 text-xs font-semibold"
            [class]="updated() ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-800'"
            >{{ updated() ? text().yes : text().no }}</span
          >
        }
      </div>
      <p class="mt-1 text-lg font-semibold break-words text-slate-900 tabular-nums">{{ value() }}</p>
      <p class="mt-1 text-xs text-slate-700">{{ detail() }}</p>
    </div>
  `,
  host: { class: 'block h-full' },
})
export class GraphNode {
  readonly name = input.required<string>();
  readonly kind = input.required<GraphNodeKind>();
  readonly value = input.required<string>();
  readonly detail = input('');
  /** Did this node change or re-run in the last action? `null` before the first action. */
  readonly updated = input<boolean | null>(null);

  protected readonly text = computed(() => KIND_TEXT[this.kind()]);
}
