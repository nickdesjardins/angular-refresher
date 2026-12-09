import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CodeBlock } from '../../../shared/ui/code-block';
import { deferHoverNow } from '../control-flow.snippets';
import { CheatSheetPreview } from './cheat-sheet-preview';

/**
 * `@defer (on hover(cheatSheetLink))`: load a preview when the pointer rests on a link.
 *
 * Angular's hover trigger listens to mouseenter, mouseover AND focusin, so keyboard users trigger
 * it by tabbing to the link. That only works because the target is focusable: a plain <div> or
 * <span> target would leave keyboard users without the preview. The link stays in the page after
 * the preview loads, so focus is never lost.
 */
@Component({
  selector: 'app-defer-hover-demo',
  imports: [CodeBlock, RouterLink, CheatSheetPreview],
  template: `
    <div class="panel space-y-4">
      <h3 class="text-lg font-semibold text-slate-900">on hover: a preview for a link</h3>
      <p class="leading-relaxed text-slate-700">
        Point at the link, or tab to it: the preview's chunk downloads and renders below. Clicking the link
        still navigates as usual.
      </p>
      <p>
        <a #cheatSheetLink routerLink="/then-vs-now" class="link">Open the Then → Now cheat sheet</a>
      </p>

      @defer (on hover(cheatSheetLink)) {
        <app-cheat-sheet-preview />
      } @placeholder {
        <p class="rounded-lg border-2 border-dashed border-slate-400 bg-slate-50 p-5 text-slate-800">
          &#64;placeholder: the preview appears once the link above is hovered or focused.
        </p>
      } @error {
        <p role="alert" class="rounded-lg border border-rose-300 bg-rose-50 p-4 text-rose-900">
          &#64;error: the preview's JavaScript chunk could not be downloaded.
        </p>
      }

      <app-code-block [code]="snippet" caption="defer-hover-demo.ts (template)" language="html" />
    </div>
  `,
  host: { class: 'block' },
})
export class DeferHoverDemo {
  protected readonly snippet = deferHoverNow;
}
