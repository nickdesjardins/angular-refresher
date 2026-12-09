import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../rxjs.snippets';
import { FlatteningPlayground } from './flattening-playground';

interface PolicyRow {
  readonly operator: string;
  readonly whileBusy: string;
  readonly useFor: string;
}

/** Section 3: the four flattening operators racing the same clicks. */
@Component({
  selector: 'app-flattening-section',
  imports: [Callout, CodeBlock, DemoSection, FlatteningPlayground, ThenNow],
  template: `
    <app-demo-section
      heading="Flattening operators: switchMap, mergeMap, concatMap, exhaustMap"
      sectionId="flattening"
      summary="Each click becomes an HTTP request, that is, an Observable inside an Observable. A flattening operator subscribes to those inner Observables for you, and the four differ in one decision only: what to do with a new request while an earlier one is still running."
    >
      <div class="panel">
        <h3 class="text-lg font-semibold text-slate-900">One button, four lanes</h3>
        <p class="mt-1 mb-4 text-sm text-slate-700">
          Every click offers <code class="code-inline">GET /api/echo?value=…&amp;delay=…</code> to each lane; the
          lane's operator decides whether it is sent now, later or never. The fake server answers after the
          requested delay.
        </p>
        <app-flattening-playground />
      </div>

      <div class="overflow-x-auto rounded-lg border border-slate-200 bg-white" tabindex="0" role="region" aria-label="Flattening operators compared">
        <table class="w-full text-left text-sm">
          <caption class="px-4 pt-3 text-left font-semibold text-slate-900">
            A new request arrives while one is still running. What happens?
          </caption>
          <thead class="border-b border-slate-200 text-slate-900">
            <tr>
              <th scope="col" class="px-4 py-2 font-semibold">Operator</th>
              <th scope="col" class="px-4 py-2 font-semibold">While busy</th>
              <th scope="col" class="px-4 py-2 font-semibold">Use it for</th>
            </tr>
          </thead>
          <tbody>
            @for (row of policies; track row.operator) {
              <tr class="border-b border-slate-100 last:border-0">
                <th scope="row" class="px-4 py-2 font-mono font-semibold text-slate-900">{{ row.operator }}</th>
                <td class="px-4 py-2 text-slate-700">{{ row.whileBusy }}</td>
                <td class="px-4 py-2 text-slate-700">{{ row.useFor }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <app-code-block caption="flattening/flattening-lane.ts (excerpt)" [code]="snippets.laneExcerpt" />

      <app-callout kind="legacy" heading="Subscribing inside subscribe()">
        <p>
          A common habit in older Angular code was
          <code class="code-inline">clicks.subscribe(n =&gt; http.get(…).subscribe(…))</code>.
          That behaves like mergeMap with none of the control: no cancellation, no ordering, and inner
          subscriptions nothing ever unsubscribes. Choose the operator that states your policy instead, and
          keep a single subscription (or none: <code class="code-inline">toSignal()</code> and the async pipe
          subscribe for you).
        </p>
      </app-callout>

      <app-then-now
        heading="From patched dot-chains to pipeable operators"
        [thenCode]="snippets.operatorsThen"
        [nowCode]="snippets.operatorsNow"
        thenLabel="Older Angular (RxJS 5)"
        nowLabel="Angular 22 (RxJS 7)"
        thenCaption="RxJS 5 patch imports"
        nowCaption="RxJS 7 pipe()"
      >
        <p>
          RxJS 5 added operators to <code class="code-inline">Observable.prototype</code> through side-effect imports
          such as <code class="code-inline">import 'rxjs/add/operator/switchMap'</code>. One file's import made the
          operator available everywhere, a forgotten import failed only at run time, and the bundler could not
          drop unused operators. Pipeable operators (RxJS 5.5, the Angular 5 era) are plain functions combined
          with <code class="code-inline">pipe()</code>. They were imported from
          <code class="code-inline">'rxjs/operators'</code> until RxJS 7.2 exported them from
          <code class="code-inline">'rxjs'</code> itself.
          <code class="code-inline">flatMap</code>, the old alias of mergeMap, is deprecated.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class FlatteningSection {
  protected readonly snippets = snippets;

  protected readonly policies: readonly PolicyRow[] = [
    {
      operator: 'switchMap',
      whileBusy: 'Cancels (unsubscribes from) the running request and starts the new one.',
      useFor: 'Search, typeahead, loading data for the current route or selection.',
    },
    {
      operator: 'mergeMap',
      whileBusy: 'Starts the new request too; any number run at once and answer in any order.',
      useFor: 'Independent work: deleting several items, uploads, fire-and-forget logging.',
    },
    {
      operator: 'concatMap',
      whileBusy: 'Queues the new request and starts it when the running one completes.',
      useFor: 'Writes that must keep their order, such as auto-saving successive drafts.',
    },
    {
      operator: 'exhaustMap',
      whileBusy: 'Ignores the new request; only clicks after the running one completes count.',
      useFor: 'Submit, login and refresh buttons: no double submits.',
    },
  ];
}
