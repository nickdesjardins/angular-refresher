import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../rxjs.snippets';
import { ToObservableDemo } from './to-observable-demo';
import { ToSignalDemo } from './to-signal-demo';

interface InteropRow {
  readonly api: string;
  readonly direction: string;
  readonly remember: string;
}

/** Section 5: the @angular/core/rxjs-interop cheat sheet, with the two core functions live. */
@Component({
  selector: 'app-bridge-section',
  imports: [Callout, CodeBlock, DemoSection, ThenNow, ToObservableDemo, ToSignalDemo],
  template: `
    <app-demo-section
      heading="Bridging signals and Observables"
      sectionId="bridge"
      summary="Signals hold state, Observables describe events over time, and @angular/core/rxjs-interop converts between them. Use the bridge at the edges: keep the RxJS pipeline where timing matters, and hand the result to the template as a signal."
    >
      <div class="overflow-x-auto rounded-lg border border-slate-200 bg-white" tabindex="0" role="region" aria-label="rxjs-interop cheat sheet">
        <table class="w-full text-left text-sm">
          <caption class="px-4 pt-3 text-left font-semibold text-slate-900">
            Cheat sheet: &#64;angular/core/rxjs-interop
          </caption>
          <thead class="border-b border-slate-200 text-slate-900">
            <tr>
              <th scope="col" class="px-4 py-2 font-semibold">API</th>
              <th scope="col" class="px-4 py-2 font-semibold">Converts</th>
              <th scope="col" class="px-4 py-2 font-semibold">Remember</th>
            </tr>
          </thead>
          <tbody>
            @for (row of cheatSheet; track row.api) {
              <tr class="border-b border-slate-100 align-top last:border-0">
                <th scope="row" class="px-4 py-2 font-mono text-xs font-semibold whitespace-nowrap text-slate-900">
                  {{ row.api }}
                </th>
                <td class="px-4 py-2 whitespace-nowrap text-slate-700">{{ row.direction }}</td>
                <td class="px-4 py-2 text-slate-700">{{ row.remember }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">toSignal(): an RxJS store read as signals</h3>
          <p class="mt-1 mb-4 text-sm text-slate-700">
            A BehaviorSubject-based store, the common pre-signals pattern, read by a signal-based component.
          </p>
          <app-to-signal-demo />
        </div>
        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">toObservable(): later, and only the latest value</h3>
          <p class="mt-1 mb-4 text-sm text-slate-700">
            A subscriber to <code class="code-inline">toObservable(value)</code> logs what it receives.
          </p>
          <app-to-observable-demo />
        </div>
      </div>

      <app-code-block caption="bridge/to-signal-demo.ts + to-observable-demo.ts (excerpt)" [code]="snippets.bridgeNow" />

      <app-callout kind="warning" heading="toSignal() errors surface when the signal is read">
        <p>
          If the Observable errors, toSignal() stores the error and throws it from every read of the signal, so
          the template that reads it fails. Handle errors inside the pipe with catchError() (as the typeahead
          does), or use a resource, whose error() and status() report failures without throwing.
        </p>
      </app-callout>

      <app-callout kind="tip" heading="Call toSignal() once, in a field initializer">
        <p>
          Every call is a new subscription, which is why Angular refuses calls from a reactive context such as a
          template or computed() (NG0602, a development-mode check). It also needs an injection context (NG0203)
          to inject the DestroyRef that ends the subscription, unless you pass
          <code class="code-inline">&#123; injector &#125;</code>.
          Create the signal once, as a field, and read it wherever you need the value.
        </p>
      </app-callout>

      <app-then-now
        heading="From the async pipe to toSignal()"
        [thenCode]="snippets.asyncPipeThen"
        [nowCode]="snippets.toSignalNow"
        thenCaption="feature-list.component.ts"
        nowCaption="feature-list.ts"
      >
        <p>
          The async pipe still works, and the toSignal() demo above uses it for comparison. It was the best tool
          older Angular had: it subscribed and unsubscribed for you. Its limits show up quickly, though: the value
          exists only in the template (code needs a second subscription), several pipes on one stream mean
          several subscriptions, and the ngIf trick <code class="code-inline">(… | async) as x; else loading</code>
          hides falsy values such as 0.
        </p>
        <p>
          toSignal() subscribes once, in the class. The value works in computed(), in effects and in the
          template alike, and the subscription ends when the component is destroyed.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class BridgeSection {
  protected readonly snippets = snippets;

  protected readonly cheatSheet: readonly InteropRow[] = [
    {
      api: 'toSignal(obs$, { initialValue })',
      direction: 'Observable → signal',
      remember:
        'Subscribes immediately and unsubscribes when its component or service is destroyed. Holds initialValue (undefined if you give none) until the first emission.',
    },
    {
      api: 'toSignal(obs$, { requireSync: true })',
      direction: 'Observable → signal',
      remember:
        'For sources that emit synchronously on subscribe (BehaviorSubject, startWith(), of()): the type has no undefined. Throws NG0601 if nothing arrives synchronously.',
    },
    {
      api: 'toObservable(signal)',
      direction: 'signal → Observable',
      remember:
        'Emits from an effect: asynchronously, and only the latest value when the signal is set several times in a row. Completes when its owner is destroyed.',
    },
    {
      api: 'takeUntilDestroyed(destroyRef?)',
      direction: 'cleanup',
      remember:
        'Completes the stream when the component, directive or service is destroyed. Without an argument it must run in an injection context.',
    },
    {
      api: 'rxResource({ params, stream })',
      direction: 'Observable → resource',
      remember:
        'A resource whose loader returns an Observable; it gets status(), error() and cancellation. The stream must emit at least once (NG0991 otherwise).',
    },
    {
      api: 'outputFromObservable(obs$)',
      direction: 'Observable → output',
      remember:
        'Declares a component output fed by an Observable; its emissions go to the parent listeners. Handle errors in the pipe: Angular does not.',
    },
    {
      api: 'outputToObservable(output)',
      direction: 'output → Observable',
      remember: 'The reverse: treat any output(), or outputFromObservable(), as an Observable.',
    },
  ];
}
