import { Component } from '@angular/core';
import { ActivityLogPanel } from '../../../core/activity-log/activity-log-panel';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { EnvironmentInjectorDemo } from './environment-injector-demo';

@Component({
  selector: 'app-environment-section',
  imports: [ActivityLogPanel, Callout, CodeBlock, DemoSection, EnvironmentInjectorDemo, ThenNow],
  template: `
    <app-demo-section
      sectionId="environment"
      heading="Environment injectors: app, routes and initializers"
      summary="Besides the element tree there is a second hierarchy that has nothing to do with the DOM. The root environment injector holds the app.config providers and every @Service(); each route with providers gets a child injector; and you can create your own."
    >
      <app-environment-injector-demo />

      <app-activity-log-panel
        heading="DI events (same log as above)"
        [sources]="['di']"
        [live]="false"
        maxHeight="12rem"
        emptyText="No DI events yet. Create a feature injector above."
      />

      <app-code-block caption="Route-level providers (illustrative example)" [code]="snippets.routeProviders" />

      <app-callout kind="note" heading="Route injectors outlive the route by default">
        <p>
          The router creates a route's injector the first time the route matches and keeps it, so
          its services keep their state when you navigate away and come back. Add
          <code class="code-inline">withAutoCleanupInjectors()</code> (stable since Angular 22.2) to
          <code class="code-inline">provideRouter()</code> to destroy injectors of routes that are no
          longer active.
        </p>
      </app-callout>

      <app-then-now
        heading="APP_INITIALIZER became provideAppInitializer()"
        [thenCode]="snippets.initializerThen"
        [nowCode]="snippets.initializerNow"
        thenCaption="app.module.ts"
        nowCaption="app.config.ts, environment-injector-demo.ts"
      >
        <p>
          Startup work used to be a multi provider for the
          <code class="code-inline">APP_INITIALIZER</code> token with a factory that returned the
          function to run. <code class="code-inline">provideAppInitializer()</code> takes the function
          itself and runs it in an injection context, so it can call
          <code class="code-inline">inject()</code>. Its sibling
          <code class="code-inline">provideEnvironmentInitializer()</code> runs whenever the
          environment injector it is provided in is created. The
          <code class="code-inline">APP_INITIALIZER</code>,
          <code class="code-inline">ENVIRONMENT_INITIALIZER</code> and
          <code class="code-inline">PLATFORM_INITIALIZER</code> tokens are deprecated since v19.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class EnvironmentSection {
  protected readonly snippets = diSnippets;
}
