import { Component, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';
import { BuildStatusBadge } from './build-status-badge';
import { RECENT_BUILDS, VIEW_MODES, ViewMode } from './builds';

/**
 * A view-mode switcher: one @switch picks between three completely different templates.
 *
 * `@let mode = viewMode();` first copies the signal's value into a template variable. That is what
 * makes `@default never;` work: exhaustiveness checking relies on TypeScript narrowing, which
 * works on variables but not on function calls such as `viewMode()`. With it, adding a value to
 * `ViewMode` without a matching @case fails `ng build` with a type error.
 */
@Component({
  selector: 'app-build-board',
  imports: [BuildStatusBadge],
  template: `
    <div class="panel space-y-5">
      <div>
        <h3 class="text-lg font-semibold text-slate-900">Recent builds, three ways</h3>
        <p class="mt-1 leading-relaxed text-slate-700">
          The view switch renders one of three templates. Inside each one, the status badge is a second,
          smaller &#64;switch that groups cases and has a real &#64;default (build #136 reports a status
          the badge does not know).
        </p>
      </div>

      <div role="group" aria-label="View mode" class="flex flex-wrap gap-2">
        @for (option of viewModes; track option.value) {
          <button
            type="button"
            class="btn"
            [class.btn-primary]="viewMode() === option.value"
            [class.btn-secondary]="viewMode() !== option.value"
            [attr.aria-pressed]="viewMode() === option.value"
            (click)="viewMode.set(option.value)"
          >
            {{ option.label }}
          </button>
        }
      </div>

      @let mode = viewMode();
      @switch (mode) {
        @case ('cards') {
          <ul class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            @for (build of builds; track build.id) {
              <li class="flex flex-col gap-2 rounded-lg border border-slate-300 bg-white p-4">
                <h4 class="font-semibold text-slate-900">#{{ build.id }} {{ build.title }}</h4>
                <p class="text-sm text-slate-700">
                  <code class="code-inline">{{ build.branch }}</code> · {{ build.duration }}
                </p>
                <app-build-status-badge [status]="build.status" />
              </li>
            }
          </ul>
        }
        @case ('table') {
          <!-- On narrow screens the table scrolls inside this focusable region, not the whole page. -->
          <div tabindex="0" role="region" [attr.aria-labelledby]="tableCaptionId" class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <caption [id]="tableCaptionId" class="sr-only">Recent builds</caption>
              <thead class="border-b border-slate-300 text-slate-800">
                <tr>
                  <th scope="col" class="py-2 pr-3 font-semibold">Build</th>
                  <th scope="col" class="py-2 pr-3 font-semibold">Branch</th>
                  <th scope="col" class="py-2 pr-3 font-semibold">Status</th>
                  <th scope="col" class="py-2 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200 text-slate-700">
                @for (build of builds; track build.id) {
                  <tr>
                    <th scope="row" class="py-2 pr-3 font-medium text-slate-900">#{{ build.id }} {{ build.title }}</th>
                    <td class="py-2 pr-3"><code class="code-inline">{{ build.branch }}</code></td>
                    <td class="py-2 pr-3"><app-build-status-badge [status]="build.status" /></td>
                    <td class="py-2">{{ build.duration }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
        @case ('list') {
          <ul class="divide-y divide-slate-200 rounded-lg border border-slate-300 bg-white text-sm">
            @for (build of builds; track build.id) {
              <li class="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                <span class="font-mono text-slate-700">#{{ build.id }}</span>
                <app-build-status-badge [status]="build.status" />
                <span class="text-slate-900">{{ build.title }}</span>
              </li>
            }
          </ul>
        }
        @default never;
      }
    </div>
  `,
  host: { class: 'block' },
})
export class BuildBoard {
  protected readonly builds = RECENT_BUILDS;
  protected readonly viewModes = VIEW_MODES;
  protected readonly viewMode = signal<ViewMode>('cards');
  protected readonly tableCaptionId = uniqueId('builds-caption');
}
