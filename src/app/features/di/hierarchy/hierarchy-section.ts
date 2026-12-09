import { Component } from '@angular/core';
import { ActivityLogPanel } from '../../../core/activity-log/activity-log-panel';
import { Callout } from '../../../shared/ui/callout';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { CounterPlayground } from './counter-playground';

@Component({
  selector: 'app-hierarchy-section',
  imports: [ActivityLogPanel, Callout, CounterPlayground, DemoSection, ThenNow],
  template: `
    <app-demo-section
      sectionId="hierarchy"
      heading="Hierarchical injectors: root and component scopes"
      summary="When something calls inject(), Angular checks the requesting element first, then each parent element up the tree, then the environment injectors (route, then root). The first provider it finds decides whether an instance is shared or isolated."
    >
      <app-counter-playground />

      <app-activity-log-panel
        heading="DI events"
        [sources]="['di']"
        maxHeight="14rem"
        emptyText="No DI events yet. Press a +1 button or add a panel."
      />

      <app-then-now
        heading="@Injectable({ providedIn: 'root' }) became @Service()"
        thenLabel="Angular 6 to 21"
        [thenCode]="snippets.serviceThen"
        [nowCode]="snippets.serviceNow"
        thenCaption="counters.ts"
        nowCaption="counters.ts, counter-panel.ts"
      >
        <p>
          Before <code class="code-inline">providedIn</code> existed (v6), apps listed their
          app-wide services in an NgModule's <code class="code-inline">providers</code>. From Angular
          6 to 21,
          <code class="code-inline">&#64;Injectable(&#123; providedIn: 'root' &#125;)</code> was the
          standard way to declare an app-wide singleton. Version 22 adds
          <code class="code-inline">&#64;Service()</code>: the same lazily created, tree-shakable root
          singleton, and <code class="code-inline">&#64;Service(&#123; autoProvided: false &#125;)</code>
          for classes that should exist only where a <code class="code-inline">providers</code> array
          lists them, like ScopedCounter above.
        </p>
        <p>
          <code class="code-inline">&#64;Service</code> supports only
          <code class="code-inline">inject()</code>. Keep <code class="code-inline">&#64;Injectable</code>
          for constructor injection, for <code class="code-inline">useClass</code>,
          <code class="code-inline">useValue</code>, <code class="code-inline">useExisting</code> or
          <code class="code-inline">useFactory</code> on the decorator, and for non-root scopes such as
          <code class="code-inline">providedIn: 'platform'</code>. The
          <code class="code-inline">ng generate &#64;angular/core:service</code> migration converts the
          rest.
        </p>
      </app-then-now>

      <app-callout kind="note" heading="Instance ids are deterministic on purpose">
        <p>
          The numbers come from a root InstanceTracker service, not from random values or timestamps.
          This page is prerendered: the server and the browser each create the counters in the same
          order, so hydration finds exactly the text the server rendered.
        </p>
      </app-callout>
    </app-demo-section>
  `,
})
export class HierarchySection {
  protected readonly snippets = diSnippets;
}
