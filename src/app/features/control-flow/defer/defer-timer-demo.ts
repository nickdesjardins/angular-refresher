import { Component, signal } from '@angular/core';
import { CodeBlock } from '../../../shared/ui/code-block';
import { deferTimerNow } from '../control-flow.snippets';
import { FeedbackPrompt } from './feedback-prompt';

/**
 * `@defer (on timer(3s))`: start loading 3 seconds after the @placeholder has rendered.
 *
 * A timer (like `on idle` or `on immediate`) would fire right after the page loads, long before
 * anyone scrolls down here, so this demo is "armed" by a button: `@if (armed())` creates a brand
 * new @defer block each time, which renders its placeholder and starts a new 3-second timer.
 * On the second run the chunk is already in memory, so the content appears as soon as the timer
 * fires, without a download.
 *
 * The Start/Reset button is outside the @defer block, so it never disappears while focused.
 */
@Component({
  selector: 'app-defer-timer-demo',
  imports: [CodeBlock, FeedbackPrompt],
  template: `
    <div class="panel space-y-4">
      <h3 class="text-lg font-semibold text-slate-900">on timer: content that waits a moment</h3>
      <p class="leading-relaxed text-slate-700">
        The timer starts when the &#64;placeholder renders. Press Start, then wait three seconds.
      </p>

      <div class="flex flex-wrap items-center gap-3">
        <button type="button" class="btn btn-primary" (click)="armed.set(!armed())">
          {{ armed() ? 'Reset the timer demo' : 'Start the 3-second timer' }}
        </button>
        <!-- Worded to stay true both before and after the prompt has replaced the placeholder. -->
        <p role="status" class="text-sm text-slate-700">
          {{ armed() ? 'Armed: 3 seconds after the placeholder below appears, the prompt replaces it.' : 'Not started.' }}
        </p>
      </div>

      @if (armed()) {
        @defer (on timer(3s)) {
          <app-feedback-prompt />
        } @placeholder {
          <p class="rounded-lg border-2 border-dashed border-slate-400 bg-slate-50 p-5 text-slate-800">
            &#64;placeholder: waiting for the 3-second timer…
          </p>
        } @error {
          <p role="alert" class="rounded-lg border border-rose-300 bg-rose-50 p-4 text-rose-900">
            &#64;error: the prompt's JavaScript chunk could not be downloaded.
          </p>
        }
      }

      <app-code-block [code]="snippet" caption="defer-timer-demo.ts (template)" language="html" />
    </div>
  `,
  host: { class: 'block' },
})
export class DeferTimerDemo {
  protected readonly armed = signal(false);
  protected readonly snippet = deferTimerNow;
}
