import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Callout } from '../../../shared/ui/callout';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { HOME_SECTIONS } from '../home-sections';
import { BOOTSTRAP_NOW, BOOTSTRAP_THEN, STANDALONE_NOW, STANDALONE_THEN } from '../home.snippets';
import { BootFileViewer } from './boot-file-viewer';
import { RenderModeTable } from './render-mode-table';

/** Section 2: from `ng build` to an interactive page, using this project's real files. */
@Component({
  selector: 'app-bootstrapping-section',
  imports: [BootFileViewer, Callout, DemoSection, RenderModeTable, RouterLink, ThenNow],
  template: `
    <app-demo-section [heading]="section.title" [summary]="section.summary" [sectionId]="section.id">
      <div class="panel">
        <h3 class="text-lg font-semibold text-slate-900">The boot sequence</h3>
        <div class="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <p class="text-sm font-semibold tracking-wide text-violet-700 uppercase">At build time: ng build</p>
            <ol class="mt-2 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
              <li>
                esbuild compiles two entry points: <code class="code-inline">src/main.ts</code> for the browser and
                <code class="code-inline">src/main.server.ts</code> for the server. Templates are compiled to
                JavaScript ahead of time, and every <code class="code-inline">import()</code> in
                <code class="code-inline">app.routes.ts</code> becomes a lazy chunk.
              </li>
              <li>
                The build then boots the server bundle once per route marked
                <code class="code-inline">RenderMode.Prerender</code> and saves each page's HTML in
                <code class="code-inline">dist/</code>.
              </li>
            </ol>
          </div>
          <div>
            <p class="text-sm font-semibold tracking-wide text-violet-700 uppercase">In the browser</p>
            <ol start="3" class="mt-2 list-decimal space-y-2 pl-5 leading-relaxed text-slate-700">
              <li>
                The browser receives finished HTML, readable before any JavaScript runs. A small inline script
                records clicks made while the JavaScript is still downloading.
              </li>
              <li>
                <code class="code-inline">main.ts</code> calls
                <code class="code-inline">bootstrapApplication(App, appConfig)</code>: Angular creates the platform
                injector, then the root environment injector from <code class="code-inline">appConfig.providers</code>.
              </li>
              <li>
                Angular creates the root component <code class="code-inline">App</code>; the router matches the URL
                against <code class="code-inline">app.routes.ts</code>, loads the page's chunk (already preloaded by a
                <code class="code-inline">modulepreload</code> link) and creates the page component.
              </li>
              <li>
                Instead of re-creating the DOM, Angular <strong>hydrates</strong> it: it adopts the server-rendered
                nodes, attaches event listeners, then replays the recorded clicks.
              </li>
              <li>
                From then on it is a single-page app: the router handles navigation, and only views whose signals,
                inputs or template events changed are re-rendered.
              </li>
            </ol>
          </div>
        </div>
        <app-callout kind="tip" heading="See it in this page's source" class="mt-5">
          <p>
            View the source of this page (Ctrl+U or Cmd+Option+U) and look for <code class="code-inline">ngh</code>
            attributes (hydration annotations), <code class="code-inline">jsaction</code> attributes plus the
            <code class="code-inline">ng-event-dispatch-contract</code> script (event replay), and a
            <code class="code-inline">modulepreload</code> link to this page's lazy chunk.
          </p>
        </app-callout>
      </div>

      <div>
        <h3 class="text-lg font-semibold text-slate-900">Read the real files</h3>
        <p class="mt-1 mb-4 leading-relaxed text-slate-700">
          These are this project's actual entry and configuration files (comments trimmed). Pick one to see when
          it runs and what it is responsible for.
        </p>
        <app-boot-file-viewer />
      </div>

      <div>
        <h3 class="text-lg font-semibold text-slate-900">How each route is rendered</h3>
        <p class="mt-1 mb-4 leading-relaxed text-slate-700">
          <code class="code-inline">app.routes.server.ts</code> gives every path a render mode. For each URL the
          server picks the most specific rule: an exact path beats a <code class="code-inline">:param</code>, which
          beats <code class="code-inline">**</code>.
        </p>
        <app-render-mode-table />
        <div class="mt-4 space-y-3 leading-relaxed text-slate-700">
          <p>
            <strong class="text-slate-900">Hydration</strong> (<code class="code-inline">provideClientHydration()</code>)
            reuses the server-rendered DOM instead of destroying and re-creating it: no flash, no wasted work. It
            relies on the first browser render producing the same DOM as the server, which is why this page starts
            its timers from clicks and never touches <code class="code-inline">window</code> while rendering.
          </p>
          <p>
            <strong class="text-slate-900">Event replay</strong> (<code class="code-inline">withEventReplay()</code>)
            closes the gap between "visible" and "interactive": a click on a prerendered button before the
            JavaScript has loaded is recorded and replayed once the page is hydrated.
          </p>
        </div>
        <app-callout kind="note" heading="New in v22: incremental hydration is on by default" class="mt-4">
          <p>
            <code class="code-inline">provideClientHydration()</code> now enables incremental hydration
            (<code class="code-inline">withIncrementalHydration()</code> is deprecated). Incremental hydration also
            turns on event replay, so <code class="code-inline">withEventReplay()</code> is only needed if you opt out
            with <code class="code-inline">withNoIncrementalHydration()</code>. A
            <code class="code-inline">&#64;defer</code> block with a <code class="code-inline">hydrate</code> trigger
            is rendered on the server but only hydrated when its trigger fires. Deferrable views are covered in the
            <a class="link" routerLink="/control-flow">Control flow &amp; &#64;defer lab</a>.
          </p>
        </app-callout>
      </div>

      <app-then-now
        heading="Bootstrapping: AppModule → bootstrapApplication()"
        [thenCode]="snippets.bootstrapThen"
        [nowCode]="snippets.bootstrapNow"
        thenCaption="app.module.ts + main.ts"
        nowCaption="main.ts + app.config.ts"
      >
        <p>
          The root NgModule is gone. <code class="code-inline">bootstrapApplication()</code> takes the root
          component and an <code class="code-inline">ApplicationConfig</code>; what the module's
          <code class="code-inline">imports</code> and <code class="code-inline">providers</code> did is now done by
          provider functions. Classes marked <code class="code-inline">&#64;Service()</code> register themselves, and
          <code class="code-inline">enableProdMode()</code> is no longer needed: production builds turn dev mode off
          for you.
        </p>
      </app-then-now>

      <app-then-now
        heading="Components: NgModule declarations → standalone imports"
        [thenCode]="snippets.standaloneThen"
        [nowCode]="snippets.standaloneNow"
        thenCaption="product-list.component.ts + products.module.ts"
        nowCaption="product-list.ts"
      >
        <p>
          A component used to belong to exactly one NgModule, and its template could only use what that module
          declared or imported, so you had to open another file to know what a template could use. Standalone
          components (the default, so there is no flag to set) list their own dependencies in
          <code class="code-inline">imports</code>. Built-in control flow needs no import at all, and a pipe such as
          <code class="code-inline">DatePipe</code> is imported on its own instead of through the catch-all module
          the old version imports.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
  host: { class: 'block' },
})
export class BootstrappingSection {
  protected readonly section = HOME_SECTIONS.bootstrapping;
  protected readonly snippets = {
    bootstrapThen: BOOTSTRAP_THEN,
    bootstrapNow: BOOTSTRAP_NOW,
    standaloneThen: STANDALONE_THEN,
    standaloneNow: STANDALONE_NOW,
  };
}
