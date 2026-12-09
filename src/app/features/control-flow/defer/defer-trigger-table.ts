import { Component } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';

interface TriggerRow {
  readonly trigger: string;
  readonly fires: string;
  readonly demo: string;
}

const TRIGGERS: readonly TriggerRow[] = [
  {
    trigger: 'on idle',
    fires:
      'The browser is idle (requestIdleCallback). The default when a @defer block names no trigger. on idle(500) also fires after 500 ms if the browser has not gone idle by then.',
    demo: 'prefetch on idle, in the consent demo',
  },
  {
    trigger: 'on viewport',
    fires:
      'The placeholder (it must have a single root element) or a referenced element enters the viewport (IntersectionObserver). Accepts literal options such as on viewport({ rootMargin: \'200px\' }).',
    demo: 'the chart at the bottom of the page',
  },
  {
    trigger: 'on interaction',
    fires: 'A click or any keydown on the placeholder or on a referenced element.',
    demo: 'the data panel',
  },
  {
    trigger: 'on hover',
    fires: 'mouseenter, mouseover or focusin on the placeholder or on a referenced element.',
    demo: 'the cheat sheet preview',
  },
  {
    trigger: 'on immediate',
    fires: 'Right after the surrounding (non-deferred) content has rendered.',
    demo: 'not used here',
  },
  {
    trigger: 'on timer(3s)',
    fires: 'A fixed time (ms or s) after the block rendered its placeholder.',
    demo: 'the feedback prompt',
  },
  {
    trigger: 'when expression',
    fires: 'The expression becomes truthy. One-time: it never reverts to the placeholder.',
    demo: 'the discussion widget',
  },
  {
    trigger: 'prefetch on … / prefetch when …',
    fires: 'Same triggers, but they only download the chunk. Rendering still waits for the main trigger.',
    demo: 'data panel (hover), discussion widget (idle)',
  },
];

/** Reference table of @defer triggers, with pointers to the demos on this page. */
@Component({
  selector: 'app-defer-trigger-table',
  template: `
    <!-- On narrow screens the table scrolls inside this focusable region, not the whole page. -->
    <div tabindex="0" role="region" [attr.aria-labelledby]="captionId" class="overflow-x-auto">
      <table class="w-full text-left text-sm">
        <caption [id]="captionId" class="mb-2 text-left font-semibold text-slate-900">
          &#64;defer triggers. Several triggers separated by ; are combined with OR.
        </caption>
        <thead class="border-b border-slate-300 text-slate-800">
          <tr>
            <th scope="col" class="py-2 pr-4 font-semibold">Trigger</th>
            <th scope="col" class="py-2 pr-4 font-semibold">Starts loading when…</th>
            <th scope="col" class="py-2 font-semibold">On this page</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 align-top text-slate-700">
          @for (row of triggers; track row.trigger) {
            <tr>
              <th scope="row" class="py-2 pr-4 font-normal">
                <code class="code-inline">{{ row.trigger }}</code>
              </th>
              <td class="py-2 pr-4">{{ row.fires }}</td>
              <td class="py-2">{{ row.demo }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  host: { class: 'block panel' },
})
export class DeferTriggerTable {
  protected readonly triggers = TRIGGERS;
  protected readonly captionId = uniqueId('defer-triggers-caption');
}
