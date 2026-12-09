import { Component, computed, input } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';

export interface ErrorSummaryItem {
  readonly message: string;
  /** Moves keyboard focus to the control the message is about. */
  readonly focus: () => void;
}

/**
 * The list of problems shown after a failed submit attempt. Each entry is a button that takes
 * the user straight to the field, which matters most for keyboard and screen reader users on a
 * long form. Used by both the Signal Forms and the Reactive Forms demo.
 *
 * Renders an <h4>: place it inside a panel that has an <h3>.
 */
@Component({
  selector: 'app-error-summary',
  template: `
    <div role="group" [attr.aria-labelledby]="headingId" class="rounded-lg border-2 border-rose-700 bg-rose-50 p-4">
      <h4 [id]="headingId" class="font-semibold text-rose-900">{{ heading() }}</h4>
      <ul class="mt-2 list-disc space-y-1 pl-5 text-sm text-rose-900">
        @for (item of items(); track $index) {
          <li>
            <button
              type="button"
              class="cursor-pointer text-left font-medium underline underline-offset-2 hover:text-rose-950"
              (click)="item.focus()"
            >
              {{ item.message }}
            </button>
          </li>
        }
      </ul>
    </div>
  `,
  host: { class: 'block' },
})
export class ErrorSummary {
  readonly items = input.required<readonly ErrorSummaryItem[]>();

  protected readonly headingId = uniqueId('error-summary-heading');

  protected readonly heading = computed(() => {
    const count = this.items().length;
    return count === 1 ? 'There is 1 problem with this form' : `There are ${count} problems with this form`;
  });
}
