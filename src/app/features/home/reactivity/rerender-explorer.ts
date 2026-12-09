import { Component, computed, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';
import { RichText } from '../../../shared/ui/rich-text';
import { RERENDER_TRIGGERS, Verdict } from './rerender-triggers';

const VERDICTS: Record<Verdict, { readonly text: string; readonly short: string; readonly classes: string }> = {
  yes: { text: 'Re-renders', short: '✓', classes: 'bg-emerald-100 text-emerald-900' },
  no: { text: 'No re-render', short: '✗', classes: 'bg-rose-100 text-rose-900' },
  'n/a': { text: 'Not applicable', short: 'n/a', classes: 'bg-slate-200 text-slate-800' },
};

/**
 * "What triggers a re-render?": pick a trigger, compare older Angular with Angular 22.
 * Toggle buttons with `aria-pressed` select the trigger shown in the comparison panel.
 */
@Component({
  selector: 'app-rerender-explorer',
  imports: [RichText],
  template: `
    <p class="text-sm text-slate-700">
      Of these {{ triggers.length }} situations, older Angular re-rendered after {{ thenCount }} (one did not exist
      before v16); Angular 22 re-renders after {{ nowCount }}. Fewer, targeted checks are the point: the other
      cases need a signal (or an explicit <code class="code-inline">markForCheck()</code>).
    </p>
    <div class="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <div>
        <p [id]="labelId" class="text-sm font-semibold text-slate-800">Pick a situation:</p>
        <ul [attr.aria-labelledby]="labelId" class="mt-2 space-y-2">
          @for (trigger of triggers; track trigger.id) {
            @let isSelected = trigger.id === selectedId();
            <li>
              <button
                type="button"
                class="flex w-full cursor-pointer items-start justify-between gap-3 rounded-lg border-2 px-3 py-2 text-left text-sm transition-colors hover:bg-violet-50"
                [class.border-violet-700]="isSelected"
                [class.bg-violet-50]="isSelected"
                [class.border-slate-300]="!isSelected"
                [class.bg-white]="!isSelected"
                [attr.aria-pressed]="isSelected"
                [attr.aria-controls]="panelId"
                (click)="selectedId.set(trigger.id)"
              >
                <!-- min-w-0: lets the label shrink (and long code in it wrap) so the badges stay inside. -->
                <span class="min-w-0 text-slate-900">
                  <app-rich-text [text]="trigger.label" />
                  <span class="sr-only">
                    (Older Angular: {{ verdicts[trigger.then.verdict].text }}; Angular 22:
                    {{ verdicts[trigger.now.verdict].text }})
                  </span>
                </span>
                <span class="flex shrink-0 gap-1 font-mono text-xs" aria-hidden="true">
                  <span class="rounded px-1.5 py-0.5" [class]="verdicts[trigger.then.verdict].classes"
                    >Then {{ verdicts[trigger.then.verdict].short }}</span
                  >
                  <span class="rounded px-1.5 py-0.5" [class]="verdicts[trigger.now.verdict].classes"
                    >Now {{ verdicts[trigger.now.verdict].short }}</span
                  >
                </span>
              </button>
            </li>
          }
        </ul>
      </div>

      <div [id]="panelId" class="panel min-w-0 self-start">
        <h4 class="font-semibold text-slate-900"><app-rich-text [text]="selected().label" /></h4>
        <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="rounded-lg border border-amber-300 bg-amber-50 p-3">
            <p class="text-sm font-semibold text-amber-900">Older Angular · zone.js</p>
            <p class="mt-2">
              <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="verdicts[selected().then.verdict].classes">{{
                verdicts[selected().then.verdict].text
              }}</span>
            </p>
            <p class="mt-2 text-sm text-slate-800"><app-rich-text [text]="selected().then.why" /></p>
          </div>
          <div class="rounded-lg border border-emerald-300 bg-emerald-50 p-3">
            <p class="text-sm font-semibold text-emerald-900">Angular 22 · zoneless, OnPush</p>
            <p class="mt-2">
              <span class="rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="verdicts[selected().now.verdict].classes">{{
                verdicts[selected().now.verdict].text
              }}</span>
            </p>
            <p class="mt-2 text-sm text-slate-800"><app-rich-text [text]="selected().now.why" /></p>
            @if (selected().fix; as fix) {
              <p class="mt-2 text-sm text-slate-800">
                <span class="font-semibold">Instead:</span> <app-rich-text [text]="fix" />
              </p>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class RerenderExplorer {
  protected readonly triggers = RERENDER_TRIGGERS;
  protected readonly verdicts = VERDICTS;
  protected readonly thenCount = RERENDER_TRIGGERS.filter((t) => t.then.verdict === 'yes').length;
  protected readonly nowCount = RERENDER_TRIGGERS.filter((t) => t.now.verdict === 'yes').length;

  protected readonly selectedId = signal(RERENDER_TRIGGERS[1].id);
  protected readonly selected = computed(
    () => this.triggers.find((trigger) => trigger.id === this.selectedId()) ?? this.triggers[0],
  );

  protected readonly labelId = uniqueId('rerender-label');
  protected readonly panelId = uniqueId('rerender-panel');
}
