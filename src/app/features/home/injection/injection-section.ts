import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityLogPanel } from '../../../core/activity-log/activity-log-panel';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { HOME_SECTIONS } from '../home-sections';
import { INJECTOR_DEMO_CODE } from '../home.snippets';
import { InjectorDemo } from './injector-demo';
import { InjectorTree } from './injector-tree';

/** Section 3: the injector hierarchy and a live component using root and element-scoped services. */
@Component({
  selector: 'app-injection-section',
  imports: [ActivityLogPanel, Callout, CodeBlock, DemoSection, InjectorDemo, InjectorTree, RouterLink],
  template: `
    <app-demo-section [heading]="section.title" [summary]="section.summary" [sectionId]="section.id">
      <div class="panel">
        <h3 class="text-lg font-semibold text-slate-900">The injector hierarchy</h3>
        <p class="mt-1 mb-5 leading-relaxed text-slate-700">
          Injectors form a tree. <code class="code-inline">inject(X)</code> first searches the element injectors,
          from the requesting component up through its ancestors, then the environment injectors, from the
          current route up to the root and the platform. The first provider found wins; if none is found, Angular
          throws. Same idea as in older versions, with environment injectors replacing NgModule injectors.
        </p>
        <app-injector-tree />
      </div>

      <div>
        <h3 class="text-lg font-semibold text-slate-900">Live: two root singletons and one service of its own</h3>
        <p class="mt-1 mb-4 leading-relaxed text-slate-700">
          This component calls <code class="code-inline">inject()</code> three times. AuthStore and ActivityLog
          are <code class="code-inline">&#64;Service()</code> singletons from the root injector; ClickCounter is
          provided by the component itself, so it lives in the component's element injector.
        </p>
        <app-injector-demo />
        <app-callout kind="tip" heading="Prove the scopes yourself" class="mt-4">
          <p>
            Sign in and count a few clicks, then open another lab and come back. AuthStore still knows you: the
            same instance serves every page until you reload (the
            <a class="link" routerLink="/routing">Routing lab</a>'s guard reads it too). ClickCounter is back to 0:
            it belonged to the previous instance of this component, destroyed when you left the page.
          </p>
        </app-callout>
      </div>

      <app-code-block [code]="code" caption="click-counter.ts + injector-demo.ts (abridged)" />

      <app-activity-log-panel
        heading="DI and session log"
        [sources]="['app', 'di']"
        emptyText="Nothing yet. Sign in, write a log entry or count a click."
        maxHeight="14rem"
      />

      <p class="leading-relaxed text-slate-700">
        Go deeper in the <a class="link" routerLink="/di">DI &amp; styling lab</a>: resolution modifiers
        (<code class="code-inline">optional</code>, <code class="code-inline">self</code>,
        <code class="code-inline">skipSelf</code>, <code class="code-inline">host</code>), injection tokens,
        factories and <code class="code-inline">viewProviders</code>.
      </p>
    </app-demo-section>
  `,
  host: { class: 'block' },
})
export class InjectionSection {
  protected readonly section = HOME_SECTIONS.injection;
  protected readonly code = INJECTOR_DEMO_CODE;
}
