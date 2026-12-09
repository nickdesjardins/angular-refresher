import { Component, input } from '@angular/core';
import { CodeBlock } from './code-block';

/**
 * Side-by-side comparison: how something was written in older Angular versions vs. Angular 22.
 *
 * The explanation is projected (<ng-content />); the two code samples are string inputs.
 * Inputs are named `thenCode`/`nowCode` (not `then`) on purpose: a class member called `then`
 * would make component instances look like Promises ("thenables") to `await`.
 *
 * Usage:
 *   <app-then-now heading="Inputs and outputs"
 *                 [thenCode]="snippets.inputsThen" [nowCode]="snippets.inputsNow"
 *                 thenCaption="product-card.component.ts" nowCaption="product-card.ts">
 *     <p>Why it changed...</p>
 *   </app-then-now>
 */
@Component({
  selector: 'app-then-now',
  imports: [CodeBlock],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">{{ heading() }}</h3>
      <div class="mt-2 space-y-2 leading-relaxed text-slate-700">
        <ng-content />
      </div>
      <div class="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div class="min-w-0">
          <p
            class="mb-2 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900"
          >
            <span aria-hidden="true">⏪</span> Then · {{ thenLabel() }}
          </p>
          <app-code-block [code]="thenCode()" [caption]="thenCaption()" [language]="language()" />
        </div>
        <div class="min-w-0">
          <p
            class="mb-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900"
          >
            <span aria-hidden="true">✅</span> Now · {{ nowLabel() }}
          </p>
          <app-code-block [code]="nowCode()" [caption]="nowCaption()" [language]="language()" />
        </div>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class ThenNow {
  /** Rendered as an <h3>; place ThenNow inside a DemoSection (h2). */
  readonly heading = input.required<string>();
  readonly thenCode = input.required<string>();
  readonly nowCode = input.required<string>();
  readonly thenLabel = input('Older Angular');
  readonly nowLabel = input('Angular 22');
  readonly thenCaption = input('Before');
  readonly nowCaption = input('After');
  readonly language = input('ts');
}
