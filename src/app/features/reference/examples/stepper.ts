import { Component, input, model } from '@angular/core';

/**
 * Testing-guide example: a number stepper whose value is two-way bindable with `model()`:
 *   <app-stepper [(value)]="guests" [max]="8" label="guests" />
 * Tested in stepper.spec.ts through a small host component (and with twoWayBinding()).
 */
@Component({
  selector: 'app-stepper',
  template: `
    <div class="inline-flex items-center gap-2">
      <button type="button" class="btn btn-secondary" [disabled]="value() <= min()" (click)="step(-1)">
        <span aria-hidden="true">−</span><span class="sr-only">Decrease {{ label() }}</span>
      </button>
      <output class="w-8 text-center font-mono" [attr.aria-label]="label()">{{ value() }}</output>
      <button type="button" class="btn btn-secondary" [disabled]="value() >= max()" (click)="step(1)">
        <span aria-hidden="true">+</span><span class="sr-only">Increase {{ label() }}</span>
      </button>
    </div>
  `,
})
export class Stepper {
  /** A writable signal input: writing it also emits `valueChange` for [(value)]. */
  readonly value = model(0);
  readonly min = input(0);
  readonly max = input(10);
  readonly label = input('value');

  protected step(delta: number): void {
    this.value.update((current) => Math.min(this.max(), Math.max(this.min(), current + delta)));
  }
}
