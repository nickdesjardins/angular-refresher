import { Component, computed, input } from '@angular/core';
import { RichText } from '../../../shared/ui/rich-text';
import { InjectorLevel, LookupStepState } from './injector-levels';

const BADGES: Record<LookupStepState, { readonly text: string; readonly classes: string }> = {
  found: { text: 'found here', classes: 'bg-emerald-100 text-emerald-900' },
  'no-provider': { text: 'no provider, keep looking', classes: 'bg-slate-200 text-slate-800' },
  'no-injector': { text: 'no injector on this route', classes: 'bg-slate-200 text-slate-800' },
  'not-reached': { text: 'not reached', classes: 'bg-white text-slate-700 ring-1 ring-slate-300' },
};

/** Header of one box in the injector diagram: name, lookup state, and what the injector holds. */
@Component({
  selector: 'app-injector-level-card',
  imports: [RichText],
  template: `
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="font-semibold text-slate-900">{{ level().name }}</p>
      <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="badge().classes">
        @if (state() !== 'not-reached') {
          Step {{ step() }}:
        }
        {{ badge().text }}
      </span>
    </div>
    <p class="mt-1 text-sm text-slate-700"><app-rich-text [text]="level().createdBy" /></p>
    <p class="mt-1 text-sm text-slate-700"><app-rich-text [text]="level().holds" /></p>
  `,
  host: { class: 'block' },
})
export class InjectorLevelCard {
  readonly level = input.required<InjectorLevel>();
  readonly state = input.required<LookupStepState>();
  /** Position in the search order (1 = searched first). */
  readonly step = input.required<number>();

  protected readonly badge = computed(() => BADGES[this.state()]);
}
