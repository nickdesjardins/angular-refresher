import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { FeatureFlagsDemo } from './feature-flags-demo';
import { SlugPipeline } from './slug-pipeline';
import { StoreDemo } from './store-demo';

@Component({
  selector: 'app-tokens-section',
  imports: [Callout, CodeBlock, DemoSection, FeatureFlagsDemo, SlugPipeline, StoreDemo, ThenNow],
  template: `
    <app-demo-section
      sectionId="tokens"
      heading="Tokens, factories and multi providers"
      summary="An InjectionToken is a DI key for values that have no class of their own: interfaces, config objects, functions, arrays. Factories decide what gets created, and multi providers collect many values under one token."
    >
      <app-feature-flags-demo />

      <app-then-now
        heading="Token defaults moved from NgModules into the token"
        [thenCode]="snippets.tokenThen"
        [nowCode]="snippets.tokenNow"
        thenCaption="tokens.ts, app.module.ts, beta-area.component.ts"
        nowCaption="feature-flags.ts, feature-flags-demo.ts, tokens.spec.ts"
      >
        <p>
          Before v6 a token was only a key: its value had to be registered in an NgModule, and
          injecting it needed <code class="code-inline">&#64;Inject(TOKEN)</code> on a constructor
          parameter. Since Angular 6 a token can carry a <code class="code-inline">factory</code> for
          its default value, so it works without any registration and is tree-shaken when unused.
        </p>
        <p>
          Overriding works exactly as before: the nearest provider wins, whether it is a component's
          <code class="code-inline">providers</code> (BetaArea above) or a test's
          <code class="code-inline">TestBed</code> configuration.
        </p>
      </app-then-now>

      <app-store-demo />

      <app-then-now
        heading="useFactory with deps became @Service({ factory })"
        [thenCode]="snippets.factoryThen"
        [nowCode]="snippets.factoryNow"
        thenCaption="app.module.ts"
        nowCaption="key-value-store.ts"
      >
        <p>
          The NgModule-era factory provider needed an exported function plus a
          <code class="code-inline">deps</code> array listing what to pass into it. A
          <code class="code-inline">&#64;Service</code> factory is an arrow function that runs in an
          injection context, so it calls <code class="code-inline">inject()</code> for whatever it
          needs, and the decision lives next to the class instead of in a module. It runs once, the
          first time something injects the service, and the root injector keeps the result.
        </p>
      </app-then-now>

      <app-slug-pipeline />

      <app-code-block caption="text-plugins.ts, slug-pipeline.ts" [code]="snippets.multiProviders" />

      <app-callout kind="note" heading="Multi providers are an extension point">
        <p>
          Angular uses the same mechanism for its own plug-in points, such as
          <code class="code-inline">NG_VALIDATORS</code> and the class-based
          <code class="code-inline">HTTP_INTERCEPTORS</code>. One thing to know: multi providers do
          not merge across injector levels. A component that registers its own TEXT_PLUGINS sees
          only the plugins registered on its own element, not its parents' as well.
        </p>
      </app-callout>
    </app-demo-section>
  `,
})
export class TokensSection {
  protected readonly snippets = diSnippets;
}
