import { Component, input } from '@angular/core';
import { GlossaryEntry } from '../../../core/http/api-models';

/** Search results shared by the RxJS typeahead and the signals-only search. */
@Component({
  selector: 'app-glossary-list',
  template: `
    <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
      @for (entry of entries(); track entry.id) {
        <li class="px-3 py-2.5">
          <p class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <code class="font-mono text-sm font-semibold text-slate-900">{{ entry.name }}</code>
            <span class="rounded bg-violet-100 px-1.5 text-xs font-medium text-violet-900">{{ entry.kind }}</span>
            <span class="text-xs text-slate-600">{{ entry.pkg }}</span>
          </p>
          <p class="mt-0.5 text-sm text-slate-700">{{ entry.summary }}</p>
        </li>
      }
    </ul>
  `,
  host: { class: 'block' },
})
export class GlossaryList {
  readonly entries = input.required<readonly GlossaryEntry[]>();
}
