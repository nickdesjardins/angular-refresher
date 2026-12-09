import { Component } from '@angular/core';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { BindingPlayground } from './binding-playground';

@Component({
  selector: 'app-bindings-section',
  imports: [BindingPlayground, DemoSection, ThenNow],
  template: `
    <app-demo-section
      sectionId="bindings"
      heading="Class and style bindings"
      summary="Bind single classes and styles, or whole sets of them, straight on the element. Nothing to import, and Angular merges static classes, [class.name] bindings and [class] bindings on the same element."
    >
      <app-binding-playground />

      <app-then-now
        heading="NgClass and NgStyle became class and style bindings"
        language="html"
        [thenCode]="snippets.classStyleThen"
        [nowCode]="snippets.classStyleNow"
        thenCaption="progress.component.html"
        nowCaption="binding-playground.ts template"
      >
        <p>
          In older Angular the NgClass and NgStyle directives were the way to set several classes or
          styles at once, because a plain <code class="code-inline">[class]</code> binding replaced
          the element's whole class list, static classes included.
        </p>
        <p>
          Today <code class="code-inline">[class]</code> accepts a string, an array or an object and
          <code class="code-inline">[style]</code> a string or an object. Both combine with static
          values and with single-name bindings such as <code class="code-inline">[class.name]</code>,
          and style bindings support units
          (<code class="code-inline">[style.width.%]</code>) and custom properties
          (<code class="code-inline">[style.--stripe-color]</code>). Bound objects are compared by
          reference, so always produce a new object, as the computed() here does. The directives
          still exist, but new code rarely needs them; the
          <code class="code-inline">&#64;angular/core:ngclass-to-class</code> and
          <code class="code-inline">&#64;angular/core:ngstyle-to-style</code> migrations convert old
          templates.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class BindingsSection {
  protected readonly snippets = diSnippets;
}
