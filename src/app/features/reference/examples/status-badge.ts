import { Component, computed, input } from '@angular/core';

export type BadgeTone = 'stable' | 'preview' | 'deprecated';

const TONE_CLASSES: Record<BadgeTone, string> = {
  stable: 'bg-emerald-100 text-emerald-900',
  preview: 'bg-amber-100 text-amber-900',
  deprecated: 'bg-rose-100 text-rose-900',
};

/**
 * Testing-guide example: a presentational component driven only by signal inputs.
 * Tested in status-badge.spec.ts with `fixture.componentRef.setInput()` and DOM queries.
 */
@Component({
  selector: 'app-status-badge',
  template: `
    <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="toneClass()">{{ label() }}</span>
  `,
})
export class StatusBadge {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('stable');

  protected readonly toneClass = computed(() => TONE_CLASSES[this.tone()]);
}
