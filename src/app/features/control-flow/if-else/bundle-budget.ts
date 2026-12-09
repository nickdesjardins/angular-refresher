import { Component, computed, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';

/** The thresholds this project's angular.json uses for the initial bundle (`500kB` / `1MB`, 1 MB = 1000 kB). */
export const WARNING_KB = 500;
export const ERROR_KB = 1000;

/**
 * @if / @else if / @else, driven by a slider.
 *
 * The four branches are mutually exclusive and evaluated top to bottom, like JavaScript's
 * `if / else if / else`. Angular creates the DOM of the matching branch and destroys the previous
 * one when the answer changes. There is no hidden DOM: the other branches simply don't exist.
 *
 * `@if (overWarningBy(); as overBy)` stores the condition's value in a template variable. Note
 * that @if tests TRUTHINESS: when the value is 0, the block does not render (the @else does).
 */
@Component({
  selector: 'app-bundle-budget',
  template: `
    <div class="panel space-y-5">
      <div>
        <h3 class="text-lg font-semibold text-slate-900">Will this bundle pass the budget?</h3>
        <p class="mt-1 leading-relaxed text-slate-700">
          This project's <code class="code-inline">angular.json</code> warns when the initial bundle
          exceeds {{ warningKb }} kB and fails the build above {{ errorKb }} kB (1 MB). Move the slider:
          the four-branch chain below picks exactly one message.
        </p>
      </div>

      <div>
        <label [for]="sliderId" class="field-label">Initial bundle size</label>
        <div class="mt-2 flex items-center gap-4">
          <input
            #slider
            type="range"
            min="0"
            max="1500"
            step="10"
            class="w-full accent-violet-700"
            [id]="sliderId"
            [value]="sizeKb()"
            [attr.aria-valuetext]="sizeKb() + ' kB'"
            [attr.aria-describedby]="hintId"
            (input)="sizeKb.set(slider.valueAsNumber)"
          />
          <span aria-hidden="true" class="w-20 shrink-0 text-right font-mono text-sm font-semibold text-slate-900">
            {{ sizeKb() }} kB
          </span>
        </div>
        <p [id]="hintId" class="field-hint">Arrow keys move in 10 kB steps. Or pick a preset:</p>
        <div role="group" aria-label="Preset sizes" class="mt-2 flex flex-wrap gap-2">
          @for (preset of presets; track preset) {
            <button type="button" class="btn btn-secondary px-2.5 py-1 font-mono text-xs" (click)="sizeKb.set(preset)">
              <span class="sr-only">Set the size to</span> {{ preset }} kB
            </button>
          }
        </div>
      </div>

      <!-- role="status": screen readers announce the new branch when it replaces the old one. -->
      <div role="status">
        @if (sizeKb() <= 150) {
          <p class="rounded-lg border-l-4 border-emerald-600 bg-emerald-50 p-4 text-emerald-900">
            <span class="block font-mono text-xs font-semibold">Branch 1: &#64;if (sizeKb() &lt;= 150)</span>
            <strong>Tiny.</strong> Fast even on a slow 3G connection.
          </p>
        } @else if (sizeKb() <= warningKb) {
          <p class="rounded-lg border-l-4 border-sky-600 bg-sky-50 p-4 text-sky-900">
            <span class="block font-mono text-xs font-semibold">Branch 2: &#64;else if (sizeKb() &lt;= warningKb)</span>
            <strong>Within budget.</strong> <code>ng build</code> stays quiet.
          </p>
        } @else if (sizeKb() <= errorKb) {
          <p class="rounded-lg border-l-4 border-amber-600 bg-amber-50 p-4 text-amber-900">
            <span class="block font-mono text-xs font-semibold">Branch 3: &#64;else if (sizeKb() &lt;= errorKb)</span>
            <strong>Budget warning.</strong> The build succeeds but prints a warning.
          </p>
        } @else {
          <p class="rounded-lg border-l-4 border-rose-600 bg-rose-50 p-4 text-rose-900">
            <span class="block font-mono text-xs font-semibold">Branch 4: &#64;else</span>
            <strong>Budget error.</strong> <code>ng build</code> fails until the bundle shrinks.
          </p>
        }
      </div>

      <div class="rounded-lg bg-slate-100 p-4 text-sm text-slate-800">
        <p class="font-mono text-xs font-semibold text-slate-700">&#64;if (overWarningBy(); as overBy)</p>
        @if (overWarningBy(); as overBy) {
          <p class="mt-1"><strong>{{ overBy }} kB</strong> over the warning budget.</p>
        } @else {
          <p class="mt-1">
            Not over the warning budget. Here <code>overWarningBy()</code> is 0, and &#64;if treats 0 as
            false, so the &#64;else branch renders.
          </p>
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class BundleBudget {
  protected readonly warningKb = WARNING_KB;
  protected readonly errorKb = ERROR_KB;
  protected readonly presets = [120, 480, 760, 1200] as const;

  protected readonly sizeKb = signal(420);
  /** 0 while within the warning budget, otherwise the excess in kB. */
  protected readonly overWarningBy = computed(() => Math.max(0, this.sizeKb() - WARNING_KB));

  protected readonly sliderId = uniqueId('bundle-size');
  protected readonly hintId = uniqueId('bundle-size-hint');
}
