import { Component, input } from '@angular/core';

/**
 * Renders a control's error messages under it. The wrapper keeps its id even when empty, so the
 * input's `aria-describedby` can always point at it.
 */
@Component({
  selector: 'app-error-list',
  template: `
    <div [id]="errorId()">
      @if (messages().length > 0) {
        <ul class="mt-1 space-y-0.5 text-sm font-medium text-rose-700">
          @for (message of messages(); track $index) {
            <li class="flex gap-1.5"><span aria-hidden="true">✗</span>{{ message }}</li>
          }
        </ul>
      }
    </div>
  `,
})
export class ErrorList {
  readonly messages = input.required<readonly string[]>();
  readonly errorId = input.required<string>();
}
