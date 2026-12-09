import { Component, computed, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';
import { RichText } from '../../../shared/ui/rich-text';
import { InjectorLevelCard } from './injector-level-card';
import {
  INJECTOR_LEVELS,
  InjectorLevel,
  InjectorLevelId,
  lookupPath,
  LookupStepState,
  TOKEN_LOOKUPS,
} from './injector-levels';

const SHORT_NAMES: Record<InjectorLevelId, string> = {
  element: 'element injectors',
  route: 'route injector',
  root: 'root environment injector',
  platform: 'platform injector',
};

const STATE_TEXT: Record<LookupStepState, string> = {
  found: 'found',
  'no-provider': 'no provider',
  'no-injector': 'none on this route',
  'not-reached': 'not reached',
};

/**
 * The injector hierarchy as nested boxes (real nested lists, so assistive tech gets the hierarchy
 * too), plus a picker that shows where a given `inject()` call is resolved.
 *
 * The diagram is a pure function of one signal: `selectedId` → `selected` → `steps`.
 */
@Component({
  selector: 'app-injector-tree',
  imports: [InjectorLevelCard, RichText],
  template: `
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
      <div>
        <p [id]="pickerLabelId" class="text-sm font-semibold text-slate-800">
          Pick a token to look up from inside <code class="code-inline">&lt;app-injector-demo&gt;</code>:
        </p>
        <div role="group" [attr.aria-labelledby]="pickerLabelId" class="mt-2 flex flex-wrap gap-2 lg:flex-col">
          @for (lookup of lookups; track lookup.id) {
            @let isSelected = lookup.id === selectedId();
            <button
              type="button"
              class="btn justify-start font-mono text-xs"
              [class.btn-primary]="isSelected"
              [class.btn-secondary]="!isSelected"
              [attr.aria-pressed]="isSelected"
              [attr.aria-controls]="diagramId"
              (click)="selectedId.set(lookup.id)"
            >
              inject({{ lookup.token }})
            </button>
          }
        </div>
        <!-- Text alternative for the diagram, announced politely when the selection changes. -->
        <div role="status" class="mt-4 rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
          <p class="font-semibold text-slate-900">inject({{ selected().token }})</p>
          <p class="mt-1">{{ pathText() }}.</p>
          <p class="mt-2"><app-rich-text [text]="selected().explanation" /></p>
        </div>
      </div>

      <figure [id]="diagramId" class="min-w-0">
        <figcaption class="mb-2 text-sm text-slate-700">
          Each box is the parent of the boxes inside it. <code class="code-inline">inject()</code> starts in the
          innermost box and walks outwards until a provider is found.
        </figcaption>
        <ol class="space-y-3">
          <li class="rounded-xl border-2 p-3" [class]="boxClasses(steps().platform.state)">
            <app-injector-level-card [level]="levels.platform" [state]="steps().platform.state" [step]="4" />
            <ol class="mt-3">
              <li class="rounded-xl border-2 p-3" [class]="boxClasses(steps().root.state)">
                <app-injector-level-card [level]="levels.root" [state]="steps().root.state" [step]="3" />
                <ol class="mt-3">
                  <li class="rounded-xl border-2 border-dashed p-3" [class]="boxClasses(steps().route.state)">
                    <app-injector-level-card [level]="levels.route" [state]="steps().route.state" [step]="2" />
                    <ol class="mt-3">
                      <li class="rounded-xl border-2 p-3" [class]="boxClasses(steps().element.state)">
                        <app-injector-level-card
                          [level]="levels.element"
                          [state]="steps().element.state"
                          [step]="1"
                        />
                      </li>
                    </ol>
                  </li>
                </ol>
              </li>
            </ol>
          </li>
        </ol>
        <p
          class="mt-3 rounded-lg border-2 px-3 py-2 text-sm"
          [class]="
            selected().foundAt === null
              ? 'border-rose-700 bg-rose-50 font-semibold text-rose-800'
              : 'border-slate-200 bg-white text-slate-700'
          "
        >
          Beyond the platform: the null injector.
          {{ selected().foundAt === null ? 'Reached: it throws NG0201.' : 'Not reached.' }}
        </p>
      </figure>
    </div>
  `,
  host: { class: 'block' },
})
export class InjectorTree {
  protected readonly lookups = TOKEN_LOOKUPS;
  protected readonly levels = Object.fromEntries(
    INJECTOR_LEVELS.map((level) => [level.id, level]),
  ) as Record<InjectorLevelId, InjectorLevel>;

  protected readonly selectedId = signal(TOKEN_LOOKUPS[1].id);
  protected readonly selected = computed(
    () => this.lookups.find((lookup) => lookup.id === this.selectedId()) ?? this.lookups[0],
  );

  /** Lookup state per level, keyed by level id for the template. */
  protected readonly steps = computed(() => {
    const path = lookupPath(this.selected());
    return Object.fromEntries(path.map((step) => [step.level, step])) as Record<
      InjectorLevelId,
      (typeof path)[number]
    >;
  });

  protected readonly pathText = computed(() => {
    const parts = lookupPath(this.selected())
      .filter((step) => step.state !== 'not-reached')
      .map((step) => `${SHORT_NAMES[step.level]}: ${STATE_TEXT[step.state]}`);
    if (this.selected().foundAt === null) {
      parts.push('null injector: throws NG0201');
    }
    return parts.join(' → ');
  });

  protected readonly pickerLabelId = uniqueId('injector-picker-label');
  protected readonly diagramId = uniqueId('injector-diagram');

  protected boxClasses(state: LookupStepState): string {
    return state === 'found' ? 'border-emerald-600 bg-emerald-50' : 'border-slate-300 bg-white';
  }
}
