import { Component, signal } from '@angular/core';
import { CodeBlock } from '../../../shared/ui/code-block';
import { deferViewportNow } from '../control-flow.snippets';
import { FeatureChart } from './feature-chart';

/**
 * `@defer (on viewport; on interaction(ref))` with every sub-block.
 *
 * - `on viewport` (no reference) watches the @placeholder's single root element with an
 *   IntersectionObserver, so the chart's chunk downloads when the placeholder scrolls into view.
 * - `on interaction(loadChartButton)` is the keyboard / screen-reader path: a screen reader's
 *   virtual cursor can read the placeholder without scrolling the page, so the observer may never
 *   fire. Triggers separated by `;` are OR-ed: whichever happens first wins.
 * - `@placeholder (minimum 500ms)`: once shown, it stays at least 500 ms (no flicker).
 * - `@loading (after 100ms; minimum 1s)`: only appears if the download takes longer than 100 ms,
 *   and then stays at least 1 s. A local production build usually loads faster than 100 ms, so
 *   use DevTools network throttling to see it.
 * - `@error`: only when the chunk download fails (offline, blocked request).
 *
 * `FeatureChart` is referenced only inside the @defer block, which is what lets the compiler
 * replace the static import with a lazy `import()`.
 */
@Component({
  selector: 'app-defer-viewport-demo',
  imports: [CodeBlock, FeatureChart],
  template: `
    <div class="panel space-y-5">
      <h3 class="text-lg font-semibold text-slate-900">A "heavy" chart, loaded when it scrolls into view</h3>
      <p class="leading-relaxed text-slate-700">
        The chart's code is not part of this page's JavaScript. It downloads when the dashed placeholder
        below enters the viewport, or immediately when you activate <strong>Load the chart now</strong>.
      </p>

      @defer (on viewport; on interaction(loadChartButton)) {
        <app-feature-chart [focusOnLoad]="loadButtonHadFocus()" />
      } @placeholder (minimum 500ms) {
        <div
          class="grid min-h-72 place-items-center rounded-lg border-2 border-dashed border-slate-400 bg-slate-50 p-6 text-center"
        >
          <div class="space-y-3">
            <p class="font-medium text-slate-800">&#64;placeholder: the chart's code has not been downloaded yet.</p>
            <p class="text-sm text-slate-600">Scrolling this box into view loads it, or use the button.</p>
            <button
              #loadChartButton
              type="button"
              class="btn btn-primary"
              (focus)="loadButtonHadFocus.set(true)"
              (click)="loadButtonHadFocus.set(true)"
            >
              Load the chart now
            </button>
          </div>
        </div>
      } @loading (after 100ms; minimum 1s) {
        <div class="grid min-h-72 place-items-center rounded-lg border border-slate-200 bg-slate-50 p-6">
          <p class="flex items-center gap-3 font-medium text-slate-800">
            <span
              aria-hidden="true"
              class="size-5 rounded-full border-2 border-violet-200 border-t-violet-700 motion-safe:animate-spin"
            ></span>
            &#64;loading: downloading the chart…
          </p>
        </div>
      } @error {
        <div role="alert" class="rounded-lg border border-rose-300 bg-rose-50 p-4 text-rose-900">
          <p class="font-semibold">&#64;error: the chart's JavaScript chunk could not be downloaded.</p>
          <p class="mt-1 text-sm">Check your connection (or DevTools request blocking), then reload the page.</p>
        </div>
      }

      <app-code-block [code]="snippet" caption="defer-viewport-demo.ts (template)" language="html" />
    </div>
  `,
  host: { class: 'block' },
})
export class DeferViewportDemo {
  protected readonly snippet = deferViewportNow;

  /**
   * Focus management: the button lives in the @placeholder, so it disappears when the chart
   * renders. If the user focused or activated it, the chart moves focus to its own heading (see
   * FeatureChart). `click` is listed too because Safari does not focus buttons on click, and
   * some screen readers activate a button without focusing it.
   */
  protected readonly loadButtonHadFocus = signal(false);
}
