import { Component } from '@angular/core';
import { CodeBlock } from '../../../shared/ui/code-block';
import { deferInteractionNow } from '../control-flow.snippets';
import { FeatureDataPanel } from './feature-data-panel';

/**
 * `@defer (on interaction(ref); prefetch on hover(ref))`.
 *
 * - `on interaction(loadPanelButton)`: render when the button is clicked or receives a keydown
 *   (any key, even Tab). The reference may point into the @placeholder, as here, or at an element
 *   elsewhere in this template.
 * - `prefetch on hover(loadPanelButton)`: start DOWNLOADING the chunk on mouseenter / mouseover /
 *   focusin, so by the time the click arrives the code is often already there.
 *
 * Because the button lives in the placeholder, Angular removes it when the panel renders. If that
 * drops focus to <body>, the panel moves it to its own heading (see FeatureDataPanel).
 */
@Component({
  selector: 'app-defer-interaction-demo',
  imports: [CodeBlock, FeatureDataPanel],
  template: `
    <div class="panel space-y-4">
      <h3 class="text-lg font-semibold text-slate-900">on interaction: a data panel loaded on demand</h3>
      <p class="leading-relaxed text-slate-700">
        Nothing about the panel is downloaded with this page. Pointing at (or tabbing to) the button
        prefetches its chunk; clicking it, or pressing any key while it has focus, renders it.
      </p>

      @defer (on interaction(loadPanelButton); prefetch on hover(loadPanelButton)) {
        <app-feature-data-panel />
      } @placeholder {
        <div class="rounded-lg border-2 border-dashed border-slate-400 bg-slate-50 p-5">
          <p class="text-slate-800">&#64;placeholder: the data panel's code has not been downloaded yet.</p>
          <button #loadPanelButton type="button" class="btn btn-primary mt-3">Load the data panel</button>
        </div>
      } @loading (after 100ms; minimum 500ms) {
        <p class="rounded-lg bg-slate-50 p-5 font-medium text-slate-800">&#64;loading: downloading the data panel…</p>
      } @error {
        <p role="alert" class="rounded-lg border border-rose-300 bg-rose-50 p-4 text-rose-900">
          &#64;error: the data panel's JavaScript chunk could not be downloaded. Reload the page to try again.
        </p>
      }

      <app-code-block [code]="snippet" caption="defer-interaction-demo.ts (template)" language="html" />
    </div>
  `,
  host: { class: 'block' },
})
export class DeferInteractionDemo {
  protected readonly snippet = deferInteractionNow;
}
