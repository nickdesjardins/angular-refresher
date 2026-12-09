import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { diSnippets } from '../di.snippets';
import { ViewProvidersDemo } from './view-providers-demo';

@Component({
  selector: 'app-view-providers-section',
  imports: [Callout, CodeBlock, DemoSection, ViewProvidersDemo],
  template: `
    <app-demo-section
      sectionId="view-providers"
      heading="providers vs viewProviders"
      summary="A component can register providers in two places. providers are visible to the component, its own template and any content projected into it. viewProviders are visible to the component and its own template only."
    >
      <app-view-providers-demo />
      <app-code-block caption="view-providers-demo.ts" [code]="snippets.viewProviders" />
      <app-callout kind="tip" heading="When to use viewProviders">
        <p>
          Use them for services that a component needs for its own internals when content projected
          by its users must not see them, share them or depend on them. Projected content is
          declared in the parent's template: its lookup still passes the host element, where it sees
          <code class="code-inline">providers</code>, but it never enters the host's own view, which
          is where <code class="code-inline">viewProviders</code> are visible.
        </p>
      </app-callout>
    </app-demo-section>
  `,
})
export class ViewProvidersSection {
  protected readonly snippets = diSnippets;
}
