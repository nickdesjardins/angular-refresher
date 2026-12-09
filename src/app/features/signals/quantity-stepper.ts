import { Component, computed, input, model, numberAttribute } from '@angular/core';
import { uniqueId } from '../../shared/utils/unique-id';

/**
 * A "−  2  +" control that supports two-way binding:
 *
 *   <app-quantity-stepper [(quantity)]="quantity" min="1" max="10" />
 *
 * `model()` declares BOTH an input named `quantity` and an output named `quantityChange`. When the
 * stepper writes the model with set(), Angular emits `quantityChange`, and `[(quantity)]` writes the
 * new value back into the parent's signal. `[(x)]` is sugar for `[x]="v" (xChange)="v = $event"`,
 * so a parent can also use the long form to route the change somewhere else (see cart-panel.ts).
 *
 * Clamping happens in the click handlers (the only place the stepper writes). An effect that
 * "corrects" the model after the fact would be state propagation through effects, which the lab
 * warns against.
 *
 * Accessibility: a labelled group of real <button>s (Tab, Enter and Space work natively) and the
 * value in an <output> live region. At a bound the button gets `aria-disabled="true"` rather than
 * `disabled`, so a keyboard user who presses "+" up to the maximum keeps focus on the button.
 * The group clips its content (`overflow-hidden`, for the rounded corners), which would cut off
 * the app's usual focus ring drawn outside the button, so the buttons draw it inside instead
 * (`focus-visible:-outline-offset-3`).
 */
@Component({
  selector: 'app-quantity-stepper',
  template: `
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span [id]="labelId" class="text-sm font-medium text-slate-800">{{ label() }}</span>
      <div
        role="group"
        [attr.aria-labelledby]="labelId"
        class="inline-flex items-center overflow-hidden rounded-lg border border-slate-500 bg-white"
      >
        <button
          type="button"
          class="grid size-9 cursor-pointer place-items-center text-lg font-semibold text-slate-900 hover:bg-slate-100 focus-visible:-outline-offset-3 aria-disabled:cursor-not-allowed aria-disabled:bg-slate-100 aria-disabled:text-slate-600"
          [attr.aria-disabled]="atMin()"
          (click)="step(-1)"
        >
          <span aria-hidden="true">−</span><span class="sr-only">Decrease</span>
        </button>
        <output
          aria-live="polite"
          class="min-w-10 border-x border-slate-300 px-2 text-center font-mono text-sm leading-9 text-slate-900 tabular-nums"
          >{{ quantity() }}</output
        >
        <button
          type="button"
          class="grid size-9 cursor-pointer place-items-center text-lg font-semibold text-slate-900 hover:bg-slate-100 focus-visible:-outline-offset-3 aria-disabled:cursor-not-allowed aria-disabled:bg-slate-100 aria-disabled:text-slate-600"
          [attr.aria-disabled]="atMax()"
          (click)="step(1)"
        >
          <span aria-hidden="true">+</span><span class="sr-only">Increase</span>
        </button>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class QuantityStepper {
  /** Two-way bindable value: input `quantity` + output `quantityChange`. */
  readonly quantity = model(1);
  /**
   * A static attribute such as `max="5"` always passes a string. `numberAttribute` converts it, so
   * the input stays typed as `number` (without the transform, strict templates reject `max="5"`).
   * Bound values such as `[max]="limit"` are numbers already and pass through unchanged.
   */
  readonly min = input(1, { transform: numberAttribute });
  readonly max = input(10, { transform: numberAttribute });
  /** Visible label; it also names the button group for assistive technology. */
  readonly label = input('Quantity');

  protected readonly labelId = uniqueId('stepper-label');
  protected readonly atMin = computed(() => this.quantity() <= this.min());
  protected readonly atMax = computed(() => this.quantity() >= this.max());

  protected step(delta: number): void {
    const next = Math.min(this.max(), Math.max(this.min(), this.quantity() + delta));
    if (next !== this.quantity()) {
      // Writing the model also emits `quantityChange`, which updates the parent.
      this.quantity.set(next);
    }
  }
}
