import { Component, output } from '@angular/core';

export type Feedback = 'helpful' | 'not-helpful';

/**
 * Testing-guide example: a component that reports a choice through an `output()`.
 * Tested in feedback-buttons.spec.ts by subscribing to the output.
 */
@Component({
  selector: 'app-feedback-buttons',
  template: `
    <div class="flex gap-2">
      <button type="button" class="btn btn-secondary" (click)="feedback.emit('helpful')">Helpful</button>
      <button type="button" class="btn btn-secondary" (click)="feedback.emit('not-helpful')">Not helpful</button>
    </div>
  `,
})
export class FeedbackButtons {
  /** The parent listens with (feedback)="...". Outputs are not RxJS subjects. */
  readonly feedback = output<Feedback>();
}
