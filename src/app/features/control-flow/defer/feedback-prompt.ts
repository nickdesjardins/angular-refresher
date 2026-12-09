import { Component, inject, signal } from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';

type Answer = 'yes' | 'not yet';

/**
 * Deferred behind `@defer (on timer(3s))` in defer-timer-demo.ts. A typical timer use case: a
 * feedback prompt or chat bubble that should never compete with the page's main content.
 *
 * The answer buttons stay in place (toggle buttons with aria-pressed) and the thank-you text goes
 * to a live region that exists from the start, so nothing focused ever disappears.
 */
@Component({
  selector: 'app-feedback-prompt',
  template: `
    <div class="rounded-lg border border-sky-300 bg-sky-50 p-4">
      <h4 class="font-semibold text-sky-900">Is this lab useful so far?</h4>
      <div role="group" aria-label="Is this lab useful so far?" class="mt-3 flex flex-wrap gap-2">
        @for (option of options; track option) {
          <button
            type="button"
            class="btn"
            [class.btn-primary]="answer() === option"
            [class.btn-secondary]="answer() !== option"
            [attr.aria-pressed]="answer() === option"
            (click)="answer.set(option)"
          >
            {{ option === 'yes' ? 'Yes' : 'Not yet' }}
          </button>
        }
      </div>
      <p role="status" class="mt-2 text-sm text-slate-800">
        @if (answer()) {
          Thanks! The answer lives only in this component's signal: nothing is sent anywhere.
        }
      </p>
    </div>
  `,
  host: { class: 'block' },
})
export class FeedbackPrompt {
  protected readonly options: readonly Answer[] = ['yes', 'not yet'];
  protected readonly answer = signal<Answer | null>(null);

  constructor() {
    inject(ActivityLog).add('defer', 'FeedbackPrompt created: its lazy chunk loaded (@defer on timer(3s)).', 'success');
  }
}
