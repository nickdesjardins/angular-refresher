import { httpResource } from '@angular/common/http';
import { afterNextRender, Component, DOCUMENT, ElementRef, inject, viewChild } from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AngularFeature } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';

/**
 * The "heavier data panel" behind `@defer (on interaction(...); prefetch on hover(...))`.
 *
 * Two separate kinds of laziness meet here:
 * 1. @defer lazy-loads this component's CODE (its own chunk). The @loading block covers that.
 * 2. Once created, the component lazy-loads its DATA with httpResource(). @defer knows nothing
 *    about that request; the component shows its own loading and error states for it.
 *
 * Imported only by defer-interaction-demo.ts, inside its @defer block.
 */
@Component({
  selector: 'app-feature-data-panel',
  template: `
    <div class="space-y-3 rounded-lg border border-slate-300 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 #heading tabindex="-1" class="font-semibold text-slate-900">Angular features, oldest first</h4>
        <!-- Never disabled and never removed: a focused control that disappears drops focus to <body>. -->
        <button type="button" class="btn btn-secondary px-2.5 py-1 text-xs" (click)="features.reload()">
          Reload data
        </button>
      </div>
      <p class="text-sm text-slate-700">
        This component's code arrived in its own chunk. Now that it exists, it requests
        <code class="code-inline">GET /api/features?sort=version</code> with httpResource().
      </p>

      <p role="status" class="text-sm font-medium text-slate-800">
        @if (features.isLoading()) {
          Fetching the feature list…
        } @else if (features.hasValue()) {
          {{ features.value().length }} features loaded.
        }
      </p>

      @if (features.error()) {
        <p role="alert" class="rounded-lg border border-rose-300 bg-rose-50 p-3 text-sm text-rose-900">
          The fake API returned an error. Use <strong>Reload data</strong> to try again.
        </p>
      } @else if (features.hasValue()) {
        <div
          tabindex="0"
          role="region"
          [attr.aria-labelledby]="captionId"
          class="max-h-80 overflow-y-auto rounded-lg border border-slate-200"
        >
          <table class="w-full text-left text-sm">
            <caption [id]="captionId" class="sr-only">Angular features by the version that introduced them</caption>
            <thead class="sticky top-0 bg-slate-100 text-slate-800">
              <tr>
                <th scope="col" class="px-3 py-2 font-semibold">Feature</th>
                <th scope="col" class="px-3 py-2 font-semibold">Category</th>
                <th scope="col" class="px-3 py-2 font-semibold">Introduced</th>
                <th scope="col" class="px-3 py-2 font-semibold">Stable</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-slate-700">
              @for (feature of features.value(); track feature.id) {
                <tr>
                  <th scope="row" class="px-3 py-1.5 font-medium text-slate-900">{{ feature.name }}</th>
                  <td class="px-3 py-1.5">{{ feature.category }}</td>
                  <td class="px-3 py-1.5 font-mono">v{{ feature.introduced }}</td>
                  <td class="px-3 py-1.5 font-mono">
                    @if (feature.stable; as stable) {
                      v{{ stable }}
                    } @else {
                      not yet
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  host: { class: 'block' },
})
export class FeatureDataPanel {
  /** Starts the request as soon as this (deferred, browser-only) component is created. */
  protected readonly features = httpResource<AngularFeature[]>(() => '/api/features?sort=version');
  protected readonly captionId = uniqueId('feature-table-caption');

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    inject(ActivityLog).add(
      'defer',
      'FeatureDataPanel created: its lazy chunk loaded (@defer on interaction, prefetched on hover).',
      'success',
    );

    const document = inject(DOCUMENT);
    afterNextRender(() => {
      // The "Load the data panel" button lived in the @placeholder, which Angular has removed. If it
      // had focus, focus fell back to <body>: continue from this panel's heading instead.
      const active = document.activeElement;
      if (active === null || active === document.body) {
        this.heading().nativeElement.focus({ preventScroll: true });
      }
    });
  }
}
