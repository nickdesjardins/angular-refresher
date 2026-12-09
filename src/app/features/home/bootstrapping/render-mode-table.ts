import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { uniqueId } from '../../../shared/utils/unique-id';
import {
  describeRenderModes,
  RENDER_MODE_INFO,
  RenderModeName,
  SERVER_RENDER_RULES,
} from './render-modes';

/**
 * "Route → render mode" table, derived at runtime rather than typed by hand:
 * - the rows come from the live router configuration (`inject(Router).config` holds the routes
 *   that app.config.ts passed to `provideRouter(routes)`, as normalised copies of the
 *   app.routes.ts entries);
 * - each row's render mode comes from matching its URL against the rules of app.routes.server.ts.
 *
 * The data is static, so plain readonly fields are enough: no signal needed.
 */
@Component({
  selector: 'app-render-mode-table',
  imports: [RouterLink],
  template: `
    <div
      role="region"
      tabindex="0"
      [attr.aria-labelledby]="captionId"
      class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <table class="w-full min-w-2xl text-left text-sm">
        <caption [id]="captionId" class="px-4 pt-4 pb-3 text-left text-slate-700">
          <span class="font-semibold text-slate-900">Route → render mode.</span>
          Rows come from the router configuration (app.routes.ts); each render mode is the rule it
          matches in app.routes.server.ts.
        </caption>
        <thead class="border-y border-slate-200 bg-slate-50 text-slate-800">
          <tr>
            <th scope="col" class="px-4 py-2 font-semibold">URL</th>
            <th scope="col" class="px-4 py-2 font-semibold">Page title</th>
            <th scope="col" class="px-4 py-2 font-semibold">Loaded with</th>
            <th scope="col" class="px-4 py-2 font-semibold">Server rule</th>
            <th scope="col" class="px-4 py-2 font-semibold">Render mode</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (row of rows; track row.url) {
            <tr>
              <th scope="row" class="px-4 py-2 align-top font-normal whitespace-nowrap">
                <a class="link font-mono" [routerLink]="row.url">{{ row.url }}</a>
                @if (row.hasChildPages) {
                  <span class="block text-xs text-slate-600">and its child pages</span>
                }
              </th>
              <td class="px-4 py-2 align-top text-slate-700">{{ row.title }}</td>
              <td class="px-4 py-2 align-top"><code class="code-inline">{{ row.loadedWith }}</code></td>
              <td class="px-4 py-2 align-top">
                @if (row.rule; as rule) {
                  <code class="code-inline">'{{ rule.path }}'</code>
                } @else {
                  <span class="text-slate-700">no rule matches</span>
                }
              </td>
              <td class="px-4 py-2 align-top">
                @if (row.rule; as rule) {
                  <span
                    class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
                    [class]="info[rule.renderMode].badge"
                    >{{ info[rule.renderMode].label }}</span
                  >
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    <dl class="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
      @for (mode of modes; track mode) {
        <div class="rounded-lg border border-slate-200 bg-white p-3">
          <dt>
            <span class="inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold" [class]="info[mode].badge">{{
              info[mode].label
            }}</span>
          </dt>
          <dd class="mt-2 text-slate-700">{{ info[mode].meaning }}</dd>
        </div>
      }
    </dl>
  `,
  host: { class: 'block' },
})
export class RenderModeTable {
  protected readonly rows = describeRenderModes(inject(Router).config, SERVER_RENDER_RULES);
  protected readonly info = RENDER_MODE_INFO;
  protected readonly modes: readonly RenderModeName[] = ['Prerender', 'Server', 'Client'];
  protected readonly captionId = uniqueId('render-mode-caption');
}
