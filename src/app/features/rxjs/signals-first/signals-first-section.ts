import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../rxjs.snippets';
import { DebouncedSearch } from './debounced-search';

interface Choice {
  readonly need: string;
  readonly use: string;
}

/** Section 6: the counterpoint. Most component state never needed RxJS. */
@Component({
  selector: 'app-signals-first-section',
  imports: [Callout, CodeBlock, DebouncedSearch, DemoSection, ThenNow],
  template: `
    <app-demo-section
      heading="When you don't need RxJS"
      sectionId="signals-first"
      summary="Older Angular code reached for Subjects whenever state had to be shared or derived, because nothing else was reactive. Signals now cover state, derived state and data loading; keep RxJS for events over time, where its operators earn their keep."
    >
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">Reach for signals</h3>
          <ul class="mt-3 space-y-2 text-sm">
            @for (choice of signalChoices; track choice.need) {
              <li>
                <span class="text-slate-700">{{ choice.need }}:</span>
                <code class="code-inline">{{ choice.use }}</code>
              </li>
            }
          </ul>
        </div>
        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">Reach for RxJS</h3>
          <ul class="mt-3 space-y-2 text-sm">
            @for (choice of rxjsChoices; track choice.need) {
              <li>
                <span class="text-slate-700">{{ choice.need }}:</span>
                <code class="code-inline">{{ choice.use }}</code>
              </li>
            }
          </ul>
        </div>
      </div>

      <div class="panel space-y-4">
        <h3 class="text-lg font-semibold text-slate-900">The typeahead without RxJS: debounced() + httpResource()</h3>
        <app-callout kind="experimental" heading="debounced() is experimental in Angular 22">
          <p>
            <code class="code-inline">debounced()</code> from <code class="code-inline">&#64;angular/core</code>
            shipped as experimental in 22.0: its API may change in a minor release, so prefer the RxJS version for
            production code today. It returns a Resource, not a Signal: read <code class="code-inline">value()</code>,
            and <code class="code-inline">status()</code> is 'loading' while it waits for the pause.
          </p>
        </app-callout>
        <app-debounced-search />
        <p class="text-sm text-slate-700">
          Compare with the RxJS typeahead at the top of the page: the same debounce, minimum length and
          cancellation, with no pipe and no subscription. RxJS stays the better tool once you need more than a
          pause: throttling, merging the query with other event streams, or a policy other than “cancel the old
          request” (concatMap, exhaustMap).
        </p>
      </div>

      <app-code-block caption="signals-first/debounced-search.ts (excerpt)" [code]="snippets.debouncedNow" />

      <app-then-now
        heading="From a BehaviorSubject store to signals"
        [thenCode]="snippets.storeThen"
        [nowCode]="snippets.storeNow"
        thenCaption="cart.service.ts"
        nowCaption="cart-store.ts"
      >
        <p>
          The older Angular store needed a private BehaviorSubject, a public Observable, a getter for the current value,
          and <code class="code-inline">map()</code> for every derived value. Each component then subscribed with
          the async pipe or by hand.
        </p>
        <p>
          A signal is readable synchronously, derived values are <code class="code-inline">computed()</code>, and
          templates read them without subscribing, so there is nothing to unsubscribe.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class SignalsFirstSection {
  protected readonly snippets = snippets;

  protected readonly signalChoices: readonly Choice[] = [
    { need: 'Local or shared state', use: 'signal()' },
    { need: 'Values derived from state', use: 'computed()' },
    { need: 'State that resets when a source changes', use: 'linkedSignal()' },
    { need: 'Loading data for the current params', use: 'resource() / httpResource()' },
    { need: 'Component inputs and two-way bindings', use: 'input() / model()' },
    { need: 'Side effects such as logging or storage', use: 'effect()' },
  ];

  protected readonly rxjsChoices: readonly Choice[] = [
    { need: 'Waiting for a pause, or limiting the rate', use: 'debounceTime() / throttleTime()' },
    { need: 'Cancelling, queueing or ignoring async work', use: 'switchMap() / concatMap() / exhaustMap()' },
    { need: 'Combining several event sources', use: 'merge() / combineLatest()' },
    { need: 'Accumulating state from events', use: 'scan()' },
    { need: 'Retrying with a delay', use: 'retry({ count, delay })' },
    { need: 'Push sources: WebSockets, server-sent events', use: 'webSocket() / new Observable()' },
  ];
}
