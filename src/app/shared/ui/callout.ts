import { Component, computed, input } from '@angular/core';

export type CalloutKind = 'note' | 'tip' | 'warning' | 'legacy' | 'experimental';

const STYLES: Record<CalloutKind, { box: string; heading: string; label: string; icon: string }> = {
  note: { box: 'border-sky-600 bg-sky-50', heading: 'text-sky-900', label: 'Note', icon: 'ℹ️' },
  tip: { box: 'border-emerald-600 bg-emerald-50', heading: 'text-emerald-900', label: 'Tip', icon: '💡' },
  warning: { box: 'border-amber-600 bg-amber-50', heading: 'text-amber-900', label: 'Watch out', icon: '⚠️' },
  legacy: { box: 'border-slate-500 bg-slate-100', heading: 'text-slate-900', label: 'Older Angular habit', icon: '🕰️' },
  experimental: {
    box: 'border-fuchsia-600 bg-fuchsia-50',
    heading: 'text-fuchsia-900',
    label: 'Experimental / developer preview',
    icon: '🧪',
  },
};

/**
 * A highlighted note box. Uses `role="note"` (not <aside>, which would create a nested
 * "complementary" landmark inside <main> and fail axe's landmark rules).
 *
 * Usage:
 *   <app-callout kind="tip" heading="Prefer computed() over effect()">
 *     <p>Derived state should be computed; effects are for side effects.</p>
 *   </app-callout>
 *
 * The input is `heading`, not `title`: a static `title="…"` attribute on <app-callout> would also
 * land on the host element as the native HTML title, and every browser would show it as a hover
 * tooltip over the whole box.
 */
@Component({
  selector: 'app-callout',
  template: `
    <div role="note" class="rounded-r-lg border-l-4 p-4" [class]="style().box">
      <!-- wrap-anywhere: the heading text is a flex item, which break-word alone cannot shrink. -->
      <p class="flex items-center gap-2 font-semibold wrap-anywhere" [class]="style().heading">
        <span aria-hidden="true">{{ style().icon }}</span>
        {{ heading() ?? style().label }}
      </p>
      <div class="mt-1.5 space-y-2 text-sm leading-relaxed text-slate-800">
        <ng-content />
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class Callout {
  readonly kind = input<CalloutKind>('note');
  /** Replaces the kind's default label (e.g. "Tip") as the box's heading. */
  readonly heading = input<string>();

  protected readonly style = computed(() => STYLES[this.kind()]);
}
