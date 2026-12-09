import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { HOME_SECTIONS } from '../home-sections';
import { ROUTING_FUNCTIONS, ROUTING_INPUTS, ROUTING_LAZY } from '../home.snippets';

/** Section 5: the three routing ideas a returning developer needs first. */
@Component({
  selector: 'app-routing-section',
  imports: [Callout, CodeBlock, DemoSection, RouterLink],
  template: `
    <app-demo-section [heading]="section.title" [summary]="section.summary" [sectionId]="section.id">
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div class="min-w-0 space-y-3">
          <h3 class="text-lg font-semibold text-slate-900">Lazy routes without NgModules</h3>
          <p class="leading-relaxed text-slate-700">
            <code class="code-inline">loadComponent</code> lazy-loads one standalone component;
            <code class="code-inline">loadChildren</code> lazy-loads a plain <code class="code-inline">Routes</code>
            array. Both take a real <code class="code-inline">import()</code>, so the bundler splits the code and
            TypeScript checks the path: no more <code class="code-inline">'./admin/admin.module#AdminModule'</code>
            strings. Open your browser's network panel and visit a lab you have not opened yet: its chunk downloads
            on the spot.
          </p>
          <app-code-block [code]="snippets.lazy" caption="app.routes.ts (excerpt)" />
        </div>
        <div class="min-w-0 space-y-3">
          <h3 class="text-lg font-semibold text-slate-900">Guards and resolvers are functions</h3>
          <p class="leading-relaxed text-slate-700">
            <code class="code-inline">CanActivateFn</code>, <code class="code-inline">CanMatchFn</code>,
            <code class="code-inline">CanDeactivateFn</code> and <code class="code-inline">ResolveFn</code> replace
            the classes that implemented <code class="code-inline">CanActivate</code> or
            <code class="code-inline">Resolve</code>. They call <code class="code-inline">inject()</code> for what
            they need and may return a <code class="code-inline">UrlTree</code> or a
            <code class="code-inline">RedirectCommand</code> to redirect.
          </p>
          <app-code-block [code]="snippets.functions" caption="guard + resolver (sketch)" />
        </div>
      </div>

      <div class="min-w-0 space-y-3">
        <h3 class="text-lg font-semibold text-slate-900">Route data as component inputs</h3>
        <p class="leading-relaxed text-slate-700">
          With <code class="code-inline">withComponentInputBinding()</code> (enabled in this app's
          <code class="code-inline">app.config.ts</code>), path params, query params, static
          <code class="code-inline">data</code> and resolved data are bound to the routed component's
          <code class="code-inline">input()</code>s of the same name; keys missing from the URL arrive as
          <code class="code-inline">undefined</code>. No more subscribing to <code class="code-inline">ActivatedRoute</code>
          to read an id.
        </p>
        <app-code-block [code]="snippets.inputs" caption="app.config.ts + feature-detail.ts (sketch)" />
      </div>

      <app-callout kind="tip" heading="See them run">
        <p>
          The <a class="link" routerLink="/routing">Routing &amp; HTTP lab</a> logs every guard decision, resolver
          call and interceptor step as you navigate, with query params bound to inputs and an interceptor chain you
          can slow down or make fail.
        </p>
      </app-callout>
    </app-demo-section>
  `,
  host: { class: 'block' },
})
export class RoutingSection {
  protected readonly section = HOME_SECTIONS.routing;
  protected readonly snippets = {
    lazy: ROUTING_LAZY,
    functions: ROUTING_FUNCTIONS,
    inputs: ROUTING_INPUTS,
  };
}
