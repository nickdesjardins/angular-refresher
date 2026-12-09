import { Component } from '@angular/core';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { ThemingDemo } from './theming-demo';

@Component({
  selector: 'app-theming-section',
  imports: [DemoSection, ThemingDemo, ThenNow],
  template: `
    <app-demo-section
      sectionId="theming"
      heading=":host, :host(.active) and theming with custom properties"
      summary=":host styles a component's own host element, :host(.active) applies only while the host has that class, and CSS custom properties let a parent theme a child without reaching into its template."
    >
      <app-theming-demo />

      <app-then-now
        heading="::ng-deep became custom properties and :host"
        [thenCode]="snippets.ngDeepThen"
        [nowCode]="snippets.ngDeepNow"
        thenCaption="parent.component.ts"
        nowCaption="theme-preview.ts, theming-demo.ts"
      >
        <p>
          Older Angular versions let a parent pierce into a child's template with
          <code class="code-inline">/deep/</code> or <code class="code-inline">&gt;&gt;&gt;</code>,
          later spelled <code class="code-inline">::ng-deep</code>. Browsers dropped those
          shadow-piercing combinators, and Angular's documentation strongly discourages any new use
          of <code class="code-inline">::ng-deep</code>: it remains only for backwards
          compatibility. The part of a selector after it escapes encapsulation (without a
          <code class="code-inline">:host</code> in front, it matches anywhere in the app), and it
          ties the parent to the child's private class names.
        </p>
        <p>
          The replacement is a contract. The child styles itself with
          <code class="code-inline">:host</code>, <code class="code-inline">:host(.state)</code> and
          <code class="code-inline">var(--knob, fallback)</code>; the parent only sets classes and
          custom properties on the child's host element. Custom properties inherit, so they also
          reach into Shadow DOM components, as the shadow card above shows.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class ThemingSection {
  protected readonly snippets = diSnippets;
}
