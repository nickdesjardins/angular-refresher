import { Component, signal } from '@angular/core';
import { CodeBlock } from '../../../shared/ui/code-block';
import { uniqueId } from '../../../shared/utils/unique-id';
import { deferWhenNow } from '../control-flow.snippets';
import { DiscussionWidget } from './discussion-widget';

/**
 * `@defer (when consented(); prefetch on idle)`.
 *
 * - `when <expression>`: render once the expression becomes truthy. It is a ONE-TIME switch:
 *   making the expression falsy again does not bring the placeholder back. To show and hide the
 *   content repeatedly, wrap the @defer block in an @if instead.
 * - `prefetch on idle`: download the chunk as soon as the browser is idle (requestIdleCallback),
 *   without rendering anything. When the user agrees, the code is usually already there.
 */
@Component({
  selector: 'app-defer-when-demo',
  imports: [CodeBlock, DiscussionWidget],
  template: `
    <div class="panel space-y-4">
      <h3 class="text-lg font-semibold text-slate-900">when + prefetch on idle: render after consent</h3>
      <p class="leading-relaxed text-slate-700">
        The widget's code is prefetched once the browser is idle, but nothing renders until you agree.
      </p>

      <div class="flex items-center gap-2">
        <input
          #consentBox
          type="checkbox"
          class="size-4 accent-violet-700"
          [id]="checkboxId"
          [checked]="consented()"
          [attr.aria-describedby]="hintId"
          (change)="consented.set(consentBox.checked)"
        />
        <label [for]="checkboxId" class="text-sm font-medium text-slate-800">
          I agree to load the discussion widget
        </label>
      </div>
      <p [id]="hintId" class="field-hint">
        Try unchecking it afterwards: &#64;defer's <code class="code-inline">when</code> is one-time, so the
        widget stays.
      </p>

      @defer (when consented(); prefetch on idle) {
        <app-discussion-widget />
      } @placeholder {
        <p class="rounded-lg border-2 border-dashed border-slate-400 bg-slate-50 p-5 text-slate-800">
          &#64;placeholder: the widget renders after you agree.
        </p>
      } @error {
        <p role="alert" class="rounded-lg border border-rose-300 bg-rose-50 p-4 text-rose-900">
          &#64;error: the widget's JavaScript chunk could not be downloaded.
        </p>
      }

      <app-code-block [code]="snippet" caption="defer-when-demo.ts (template)" language="html" />
    </div>
  `,
  host: { class: 'block' },
})
export class DeferWhenDemo {
  protected readonly consented = signal(false);
  protected readonly checkboxId = uniqueId('consent');
  protected readonly hintId = uniqueId('consent-hint');
  protected readonly snippet = deferWhenNow;
}
