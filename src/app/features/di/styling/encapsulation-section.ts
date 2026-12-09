import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { diSnippets } from '../di.snippets';
import { EmulatedDemo } from './emulated-demo';
import { NoneDemoPanel } from './none-demo';
import { ShadowDemo } from './shadow-demo';

@Component({
  selector: 'app-encapsulation-section',
  imports: [Callout, CodeBlock, DemoSection, EmulatedDemo, NoneDemoPanel, ShadowDemo],
  template: `
    <app-demo-section
      sectionId="encapsulation"
      heading="Scoped component styles: view encapsulation"
      summary="Component styles are scoped by default. The encapsulation option of @Component chooses how: Emulated (the default), None, ShadowDom, or the experimental ExperimentalIsolatedShadowDom."
    >
      <app-emulated-demo />
      <app-code-block
        caption="What emulated encapsulation does to a component's CSS"
        language="css"
        [code]="snippets.emulatedCss"
      />
      <app-callout kind="note" heading="Emulated scoping is one-way">
        <p>
          Component styles cannot leak out, but global styles still reach in. That is why this app's
          Tailwind utility classes (from the global styles.css) work inside every component. Emulated
          mode also understands <code class="code-inline">:host</code> and
          <code class="code-inline">:host-context()</code>, which it compiles to attribute selectors
          as well.
        </p>
      </app-callout>

      <app-none-demo-panel />
      <app-code-block caption="none-demo.ts" [code]="snippets.noneEncapsulation" />
      <app-callout kind="warning" heading="ViewEncapsulation.None means global CSS">
        <p>
          Every selector becomes app-wide. It can restyle elements in components that never asked
          for it, and whether it applies depends on which components happen to be on screen. If you
          need global CSS, put it in styles.css where it is easy to find. If you do use None, give
          every selector a unique prefix, as NoneDemo does.
        </p>
      </app-callout>

      <app-shadow-demo />
      <app-code-block caption="shadow-scope-card.ts" [code]="snippets.shadowEncapsulation" />
      <app-callout kind="experimental" heading="ExperimentalIsolatedShadowDom (experimental since 21.0)">
        <p>
          With <code class="code-inline">ViewEncapsulation.ShadowDom</code>, Angular copies the styles
          of its other components into each shadow root, so only truly global stylesheets such as
          styles.css are shut out. The experimental
          <code class="code-inline">ExperimentalIsolatedShadowDom</code> mode skips that copy, so only
          the component's own styles apply inside it.
        </p>
      </app-callout>
      <app-callout kind="legacy" heading="ViewEncapsulation.Native is gone">
        <p>
          Older Angular offered <code class="code-inline">ViewEncapsulation.Native</code>, built on
          the original Shadow DOM v0 API that browsers have since removed. Angular removed it too:
          <code class="code-inline">ViewEncapsulation.ShadowDom</code> uses today's standard Shadow
          DOM. The enum still skips the value 1 that Native used to have.
        </p>
      </app-callout>
    </app-demo-section>
  `,
})
export class EncapsulationSection {
  protected readonly snippets = diSnippets;
}
