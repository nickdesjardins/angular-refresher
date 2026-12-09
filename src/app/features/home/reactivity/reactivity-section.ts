import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityLogPanel } from '../../../core/activity-log/activity-log-panel';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { HOME_SECTIONS } from '../home-sections';
import {
  CHANGE_DETECTION_NOW,
  CHANGE_DETECTION_THEN,
  REACTIVE_GRAPH_CODE,
  TIMER_PROBE_CODE,
} from '../home.snippets';
import { ReactiveGraphDemo } from './reactive-graph-demo';
import { RerenderExplorer } from './rerender-explorer';
import { TimerProbe } from './timer-probe';

/** Section 4: signals, the reactive graph, and what makes a zoneless view re-render. */
@Component({
  selector: 'app-reactivity-section',
  imports: [
    ActivityLogPanel,
    Callout,
    CodeBlock,
    DemoSection,
    ReactiveGraphDemo,
    RerenderExplorer,
    RouterLink,
    ThenNow,
    TimerProbe,
  ],
  template: `
    <app-demo-section [heading]="section.title" [summary]="section.summary" [sectionId]="section.id">
      <div>
        <h3 class="text-lg font-semibold text-slate-900">Price × quantity: a reactive graph you can poke</h3>
        <p class="mt-1 mb-4 leading-relaxed text-slate-700">
          Two signals feed a <code class="code-inline">computed()</code> total; the template and an
          <code class="code-inline">effect()</code> read it. Reading a signal inside a reactive context, such as a
          <code class="code-inline">computed()</code>, an <code class="code-inline">effect()</code> or a template,
          records a dependency, so a write notifies exactly the nodes that depend on it. Try "Swap": both inputs
          change, the total recomputes to the same value, and the effect does not run.
        </p>
        <app-reactive-graph-demo />
        <app-code-block [code]="snippets.graph" caption="reactive-graph-demo.ts (abridged)" class="mt-4" />
      </div>

      <div class="panel">
        <h3 class="text-lg font-semibold text-slate-900">What triggers a re-render?</h3>
        <p class="mt-1 mb-4 leading-relaxed text-slate-700">
          Older Angular relied on zone.js to learn that "something async happened", then checked the whole tree.
          Angular 22 has no zone: a view is refreshed only when a signal it reads changes, an input changes, one of
          its template listeners fires, or <code class="code-inline">markForCheck()</code> is called. Every
          component is OnPush by default.
        </p>
        <app-rerender-explorer />
      </div>

      <div>
        <h3 class="text-lg font-semibold text-slate-900">Prove it: plain field vs signal vs markForCheck()</h3>
        <p class="mt-1 mb-4 leading-relaxed text-slate-700">
          Each card starts the same one-second <code class="code-inline">setTimeout</code> from a button click;
          only the way the callback stores its result differs. Start the first card's timer and watch the log:
          it reports the new value while the card keeps showing the old one, until a template event ("Refresh this
          card") makes Angular re-render it.
        </p>
        <ul class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <li><app-timer-probe mode="plain" /></li>
          <li><app-timer-probe mode="signal" /></li>
          <li><app-timer-probe mode="mark-for-check" /></li>
        </ul>
        <app-callout kind="note" heading="Why do the timers start from a click?" class="mt-4">
          <p>
            This page is prerendered at build time. A timer started while the component is created would also
            run during prerendering, where nobody sees it, and the first browser render must match the server
            HTML. A click only ever happens in the browser, after hydration. For browser-only start-up work use
            <code class="code-inline">afterNextRender()</code>, which never runs on the server.
          </p>
        </app-callout>
        <app-code-block [code]="snippets.probe" caption="timer-probe.ts (abridged)" class="mt-4" />
      </div>

      <app-activity-log-panel
        heading="Signals and change detection log"
        [sources]="['effect', 'signals']"
        emptyText="Nothing yet. Change the price or quantity, or start a timer."
        maxHeight="14rem"
      />

      <app-then-now
        heading="Change detection: zone.js → zoneless signals"
        [thenCode]="snippets.cdThen"
        [nowCode]="snippets.cdNow"
        thenCaption="polyfills.ts + clock.component.ts"
        nowCaption="app.config.ts + clock.ts"
      >
        <p>
          zone.js made change detection automatic by patching every async browser API, at the cost of checking
          the whole tree after each event and of surprises such as "why does a mousemove listener re-render my
          app?". Zoneless Angular inverts it: views declare what they read (signals, inputs), and only those
          views are refreshed.
        </p>
      </app-then-now>

      <app-callout kind="legacy">
        <p>
          Mutating a field and expecting the screen to follow. In a zoneless app, state that the template shows
          belongs in a signal (or comes in through an input). More in the
          <a class="link" routerLink="/signals">Signals &amp; state lab</a>.
        </p>
      </app-callout>
    </app-demo-section>
  `,
  host: { class: 'block' },
})
export class ReactivitySection {
  protected readonly section = HOME_SECTIONS.reactivity;
  protected readonly snippets = {
    graph: REACTIVE_GRAPH_CODE,
    probe: TIMER_PROBE_CODE,
    cdThen: CHANGE_DETECTION_THEN,
    cdNow: CHANGE_DETECTION_NOW,
  };
}
