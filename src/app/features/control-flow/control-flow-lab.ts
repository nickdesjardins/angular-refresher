import { Component } from '@angular/core';
import { ActivityLogPanel } from '../../core/activity-log/activity-log-panel';
import { Callout } from '../../shared/ui/callout';
import { CodeBlock } from '../../shared/ui/code-block';
import { DemoSection } from '../../shared/ui/demo-section';
import { PageHeader } from '../../shared/ui/page-header';
import { ThenNow } from '../../shared/ui/then-now';
import * as snippets from './control-flow.snippets';
import { DeferHoverDemo } from './defer/defer-hover-demo';
import { DeferInteractionDemo } from './defer/defer-interaction-demo';
import { DeferTimerDemo } from './defer/defer-timer-demo';
import { DeferTriggerTable } from './defer/defer-trigger-table';
import { DeferViewportDemo } from './defer/defer-viewport-demo';
import { DeferWhenDemo } from './defer/defer-when-demo';
import { TrackCompare } from './for-track/track-compare';
import { BundleBudget } from './if-else/bundle-budget';
import { OrderSummary } from './let/order-summary';
import { UnreadCounter } from './let/unread-counter';
import { BuildBoard } from './switch/build-board';

/**
 * Lab 2: Control Flow & Deferrable Views (route `/control-flow`, prerendered at build time).
 *
 * This page only composes; every demo is its own small component in a sub-folder:
 *   if-else/   @if / @else if / @else and `as`
 *   for-track/ @for, track, contextual variables, @empty
 *   switch/    @switch, grouped @case, @default and `@default never;`
 *   let/       @let, including `@let x = obs$ | async;`
 *   defer/     @defer with every trigger, plus one lazily loaded component per demo
 *
 * The on-viewport demo is deliberately the last demo on the page, so scrolling down is what
 * triggers it. Note for template authors: in template TEXT, `@`, `{` and `}` are syntax, so
 * the prose below writes them as `&#64;`, `&#123;` and `&#125;`.
 */
@Component({
  selector: 'app-control-flow-lab',
  imports: [
    PageHeader,
    DemoSection,
    ThenNow,
    Callout,
    CodeBlock,
    ActivityLogPanel,
    BundleBudget,
    TrackCompare,
    BuildBoard,
    OrderSummary,
    UnreadCounter,
    DeferTriggerTable,
    DeferInteractionDemo,
    DeferHoverDemo,
    DeferTimerDemo,
    DeferWhenDemo,
    DeferViewportDemo,
  ],
  template: `
    <app-page-header heading="Control Flow & Deferrable Views" eyebrow="Lab 2">
      <p>
        Angular 17 built control flow into the template language (stable since v18).
        <code class="code-inline">&#64;if</code>, <code class="code-inline">&#64;for</code> and
        <code class="code-inline">&#64;switch</code> replace the structural directives you used in older Angular.
        They need no imports and narrow types the way TypeScript does.
        <code class="code-inline">&#64;let</code> declares template variables, and
        <code class="code-inline">&#64;defer</code> lazy-loads any part of a template. Older versions could only
        lazy-load whole routes.
      </p>
      <p>
        Every demo below is live, and its source lives in
        <code class="code-inline">src/app/features/control-flow/</code>.
      </p>
    </app-page-header>

    <!-- ============================================================ @if -->
    <app-demo-section
      heading="@if, @else if and @else"
      sectionId="if"
      summary="Conditional blocks that read like JavaScript: any number of else-if branches, an optional else, and 'as' to name the condition's value."
    >
      <app-bundle-budget />

      <app-then-now
        [heading]="headings.if"
        [thenCode]="snippets.ifThen"
        [nowCode]="snippets.ifNow"
        thenCaption="budget-check.component.html"
        nowCaption="bundle-budget.ts (template)"
        language="html"
      >
        <p>
          Older Angular versions had no "else if": each extra branch was another directive pointing at an
          <code class="code-inline">&lt;ng-template&gt;</code> reference, often far from the condition.
          The blocks are now part of the template syntax, so the compiler sees the whole chain, and
          inside <code class="code-inline">&#64;if (user(); as u)</code> the alias
          <code class="code-inline">u</code> is narrowed to a non-null type.
        </p>
      </app-then-now>

      <app-callout kind="legacy" heading="The old directives still compile, but are deprecated">
        <p>
          NgIf, NgFor and NgSwitch (from <code class="code-inline">&#64;angular/common</code>) have been
          deprecated since v20, with removal planned for a future major version. Running
          <code class="code-inline">ng generate &#64;angular/core:control-flow</code> rewrites existing
          templates to the block syntax.
        </p>
      </app-callout>
    </app-demo-section>

    <!-- ============================================================ @for -->
    <app-demo-section
      heading="@for with track"
      sectionId="for"
      summary="Loops with a mandatory track expression, contextual variables ($index, $count, $first, $last, $even, $odd) and a built-in @empty block."
    >
      <app-track-compare />

      <app-callout kind="tip" heading="What to try">
        <ol class="list-decimal space-y-1 pl-5">
          <li>
            Star Apple in both lists, then press <strong>Reverse</strong>. By id, the star travels with
            Apple. By <code class="code-inline">$index</code>, it stays on the first row, which now shows
            Elderberry: local component state ended up on the wrong item.
          </li>
          <li>
            Press <strong>Insert at top</strong>. By id, one new component appears at the top. By
            <code class="code-inline">$index</code>, the new component is created at the bottom and every
            row above it is re-bound to a different fruit.
          </li>
          <li>
            Press <strong>Remove first</strong> and compare which component number disappears.
          </li>
        </ol>
      </app-callout>

      <app-then-now
        [heading]="headings.for"
        [thenCode]="snippets.forThen"
        [nowCode]="snippets.forNow"
        thenCaption="fruit-list.component.html"
        nowCaption="track-compare.ts (template)"
        language="html"
      >
        <p>
          <code class="code-inline">track</code> is required, so every loop has to answer "what makes two
          items the same item?". Track a unique, stable key such as an id.
          <code class="code-inline">track $index</code> only suits lists whose items never move: no
          reordering, and no inserting or removing except at the end (the demo re-binds every row after an
          insert at the top). Tracking the object itself re-creates every row whenever the array is
          replaced with fresh copies (for example after a refetch), which is what NgFor did without trackBy.
        </p>
        <p>
          When a tracked key stays the same but the object is a new copy, &#64;for keeps the existing row and
          only updates its bindings and component inputs, just as NgFor did when you remembered trackBy.
          The difference is that you can no longer forget it. The contextual variables are always available
          as <code class="code-inline">$index</code> and friends; aliasing them with
          <code class="code-inline">let</code> matters mostly in nested loops.
        </p>
      </app-then-now>
    </app-demo-section>

    <!-- ============================================================ @switch -->
    <app-demo-section
      heading="@switch, @case and @default"
      sectionId="switch"
      summary="One template chosen by value. Cases compare with ===, never fall through, can be grouped, and a closed union can be checked for exhaustiveness."
    >
      <app-build-board />

      <app-then-now
        [heading]="headings.switch"
        [thenCode]="snippets.switchThen"
        [nowCode]="snippets.switchNow"
        thenCaption="build-board.component.html"
        nowCaption="build-board.ts and build-status-badge.ts"
        language="html"
      >
        <p>
          The old version needed a host element or
          <code class="code-inline">&lt;ng-container&gt;</code> for the switch, and one element per case.
          Now, consecutive <code class="code-inline">&#64;case</code> blocks without a body share the next
          body, and there is no <code class="code-inline">break</code> because nothing falls through.
        </p>
        <p>
          Use a real <code class="code-inline">&#64;default</code> for open-ended data such as a status
          string from an API. For a closed union type, end with
          <code class="code-inline">&#64;default never;</code> so that adding a member without a case breaks
          the build. That check needs a variable, not a call:
          <code class="code-inline">&#64;switch (viewMode())</code> would not narrow, hence the
          <code class="code-inline">&#64;let mode = viewMode();</code> line.
        </p>
      </app-then-now>
    </app-demo-section>

    <!-- ============================================================ @let -->
    <app-demo-section
      heading="@let"
      sectionId="let"
      summary="Read-only template variables: compute a value once and reuse it, including the latest value of an Observable."
    >
      <app-order-summary />
      <app-unread-counter />

      <app-then-now
        [heading]="headings.let"
        [thenCode]="snippets.letThen"
        [nowCode]="snippets.letNow"
        thenCaption="inbox.component.html"
        nowCaption="order-summary.ts and unread-counter.ts"
        language="html"
      >
        <p>
          In older Angular versions the usual trick for naming a value in a template was to borrow a structural
          directive, which also hid the content whenever the value was falsy (0, an empty string, false).
          <code class="code-inline">&#64;let</code> simply names a value: it renders 0 like any other
          number and subscribes to the Observable once, however many bindings use it.
        </p>
      </app-then-now>

      <app-code-block
        [code]="snippets.letRules"
        caption="@let rules: the marked lines do not compile"
        language="html"
      />
      <app-callout kind="tip" heading="@let or computed()?">
        <p>
          Use <code class="code-inline">computed()</code> when the class or a unit test needs the value,
          or when the logic deserves a name. Use <code class="code-inline">&#64;let</code> for values only
          the template needs, especially unwrapped Observables and values used several times inside one
          block.
        </p>
      </app-callout>
    </app-demo-section>

    <!-- ============================================================ @defer -->
    <app-demo-section
      heading="@defer: lazy-load part of a template"
      sectionId="defer"
      summary="Wrap any part of a template in @defer and its components, directives and pipes move into a separate JavaScript chunk, downloaded only when a trigger fires."
    >
      <div class="space-y-3 leading-relaxed text-slate-700">
        <p>
          The compiler replaces each dependency used inside the block with a dynamic
          <code class="code-inline">import()</code>, so the bundler splits it into its own chunk. That only
          works for standalone components, directives and pipes that the file does not reference anywhere
          else, not even in a <code class="code-inline">viewChild()</code> query. Import them from their
          own file rather than through a barrel <code class="code-inline">index.ts</code>, or the bundler
          may keep them in the main bundle.
        </p>
        <p>
          The sub-blocks are optional. <code class="code-inline">&#64;placeholder</code> shows before the
          trigger, <code class="code-inline">&#64;loading</code> while the chunk downloads, and
          <code class="code-inline">&#64;error</code> if the download fails. Their own dependencies are
          loaded eagerly, so keep them light.
        </p>
      </div>

      <app-then-now
        [heading]="headings.defer"
        [thenCode]="snippets.deferThen"
        [nowCode]="snippets.deferNow"
        thenCaption="dashboard.component.html"
        nowCaption="dashboard.ts (template)"
        language="html"
      >
        <p>
          Lazy loading used to be a routing feature. With &#64;defer, the decision moves to the template:
          a chart below the fold, a rarely opened panel or a third-party widget can each get its own chunk
          and its own trigger, without touching the router.
        </p>
      </app-then-now>

      <app-defer-trigger-table />

      <app-callout kind="warning" heading="Watching the chunks load: turn off HMR first">
        <p>
          <code class="code-inline">ng serve</code> enables hot module replacement (HMR) by default. With
          HMR on, Angular loads the dependencies of every &#64;defer block eagerly instead of waiting for its
          triggers, so that components can be swapped at runtime, and logs NG0751 in the console. The blocks
          still render only when their triggers fire, but the Network tab no longer shows lazy loading.
        </p>
        <p>
          To watch chunks arrive in DevTools → Network (filter: JS), run
          <code class="code-inline">ng serve --no-hmr</code>, or a production build:
          <code class="code-inline">ng build</code>, then
          <code class="code-inline">npm run serve:ssr:angular-refresher</code>. The build output lists each
          lazy chunk under "Lazy chunk files", named after its component file (for example
          <code class="code-inline">feature-chart</code>).
        </p>
      </app-callout>

      <app-callout kind="note" heading="Server rendering: this page ships only the placeholders">
        <p>
          This route is prerendered at build time. On the server, a &#64;defer block renders its
          &#64;placeholder (or nothing) and its triggers never run. In the browser, hydration adopts that
          HTML and then activates the triggers. That is also why the timer demo below waits for a button:
          its trigger would otherwise fire seconds after the page loads, long before you scroll to it.
        </p>
        <p>
          The related SSR feature is incremental hydration: a block with a
          <code class="code-inline">hydrate on …</code> trigger is rendered in full on the server and only
          hydrated in the browser when that trigger fires. It has been enabled by default since v22
          (through <code class="code-inline">provideClientHydration()</code>), but it applies only to blocks
          that declare a hydrate trigger, and none on this page does.
        </p>
      </app-callout>
      <app-code-block
        [code]="snippets.incrementalHydration"
        caption="Incremental hydration (not used here)"
        language="html"
      />

      <app-defer-interaction-demo />
      <app-defer-hover-demo />
      <app-defer-timer-demo />
      <app-defer-when-demo />

      <app-activity-log-panel
        heading="@defer log: deferred components report when they are created"
        [sources]="['defer']"
        emptyText="No deferred component has been created yet. Trigger one of the demos above."
      />
    </app-demo-section>

    <!-- ============================================================ @defer on viewport (keep last) -->
    <app-demo-section
      heading="@defer on viewport, with every sub-block"
      sectionId="defer-viewport"
      summary="The chart below is not downloaded until its placeholder scrolls into view, or until you ask for it with the button."
    >
      <app-defer-viewport-demo />

      <app-callout kind="warning" heading="@error only renders for a real download failure">
        <p>
          &#64;error is not a general error boundary: it appears only when the chunk itself fails to
          download (offline, blocked request, deleted file after a deployment). An exception thrown by the
          deferred component is reported through the normal error handling instead.
        </p>
        <p>
          To see it, before scrolling down to the chart: open DevTools → Network and set throttling to
          <strong>Offline</strong>, or block the chunk's URL (its file name is next to
          <code class="code-inline">feature-chart</code> in the build output). Then scroll down or press
          <strong>Load the chart now</strong>.
        </p>
      </app-callout>
      <app-callout kind="tip" heading="Seeing @loading">
        <p>
          <code class="code-inline">&#64;loading (after 100ms; minimum 1s)</code> appears only when the
          download takes longer than 100 ms, and then stays for at least a second to avoid flicker. A
          local build is usually faster than that: pick a "Slow 4G" or "3G" throttling profile in DevTools
          to watch the placeholder → loading → content sequence.
        </p>
      </app-callout>
    </app-demo-section>

    <!-- ============================================================ testing -->
    <app-demo-section
      heading="Testing control flow and @defer"
      sectionId="testing"
      summary="Control flow is tested through the DOM; @defer blocks can be stepped through state by state."
    >
      <p class="leading-relaxed text-slate-700">
        The specs next to these demos set a signal or click a button, wait with
        <code class="code-inline">await fixture.whenStable()</code>, and assert which branch, case or rows
        are in the DOM. For &#64;defer, <code class="code-inline">DeferBlockBehavior.Manual</code> keeps every
        block in its placeholder until the test renders a state explicitly. jsdom has no
        IntersectionObserver, so <code class="code-inline">on viewport</code> would never fire on its own.
      </p>
      <app-code-block [code]="snippets.deferTesting" caption="defer-demos.spec.ts (excerpt)" language="ts" />
    </app-demo-section>
  `,
})
export class ControlFlowLab {
  protected readonly snippets = snippets;
  protected readonly headings = snippets.thenNowHeadings;
}
