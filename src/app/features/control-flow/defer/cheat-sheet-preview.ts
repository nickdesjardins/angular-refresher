import { Component, inject } from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { cheatSheetPreviewRows } from '../control-flow.snippets';

/**
 * Deferred behind `@defer (on hover(cheatSheetLink))` in defer-hover-demo.ts: a "hover card" that
 * previews the cheat sheet page. Importing the rows from the (eagerly loaded) snippets file is
 * fine: a deferred chunk may import eager code. The reverse would break the split.
 */
@Component({
  selector: 'app-cheat-sheet-preview',
  template: `
    <div class="rounded-lg border border-violet-300 bg-violet-50 p-4">
      <h4 class="font-semibold text-violet-900">Preview: the Then → Now cheat sheet</h4>
      <dl class="mt-3 divide-y divide-violet-200 text-sm">
        @for (row of rows; track row.then) {
          <div class="grid grid-cols-1 gap-1 py-2 sm:grid-cols-2 sm:gap-4">
            <dt><code class="code-inline">{{ row.then }}</code></dt>
            <dd><code class="code-inline">{{ row.now }}</code></dd>
          </div>
        }
      </dl>
      <p class="mt-2 text-sm text-slate-700">The full page covers far more than templates.</p>
    </div>
  `,
  host: { class: 'block' },
})
export class CheatSheetPreview {
  protected readonly rows = cheatSheetPreviewRows;

  constructor() {
    inject(ActivityLog).add('defer', 'CheatSheetPreview created: its lazy chunk loaded (@defer on hover).', 'success');
  }
}
