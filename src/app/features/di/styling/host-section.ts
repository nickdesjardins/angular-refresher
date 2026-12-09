import { Component } from '@angular/core';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { HostBindingDemo } from './host-binding-demo';

@Component({
  selector: 'app-host-section',
  imports: [DemoSection, HostBindingDemo, ThenNow],
  template: `
    <app-demo-section
      sectionId="host"
      heading="Host bindings without decorators"
      summary="Components and directives describe what they do to their own host element in the host object of the decorator: static attributes, property, attribute, class and style bindings, and event listeners."
    >
      <app-host-binding-demo />

      <app-then-now
        heading="&#64;HostBinding and &#64;HostListener became the host object"
        [thenCode]="snippets.hostThen"
        [nowCode]="snippets.hostNow"
        thenCaption="toggle-chip.directive.ts"
        nowCaption="toggle-chip.ts"
      >
        <p>
          In older Angular the same <code class="code-inline">host</code> object already existed, but
          the style guide recommended the decorators, so a directive decorated its fields and methods:
          <code class="code-inline">&#64;HostBinding('class.is-active')</code> on a getter,
          <code class="code-inline">&#64;HostListener('click')</code> on a method, and an
          <code class="code-inline">&#64;Input()</code>/<code class="code-inline">&#64;Output()</code>
          pair for two-way binding.
        </p>
        <p>
          Now everything that touches the host element sits in one place, the decorator's
          <code class="code-inline">host</code> object, written in template syntax:
          <code class="code-inline">'[class.is-active]'</code>,
          <code class="code-inline">'[attr.aria-pressed]'</code>,
          <code class="code-inline">'(keydown.enter)'</code>. Angular's documentation recommends it
          over the decorators, and <code class="code-inline">model()</code> replaces the input/output
          pair behind <code class="code-inline">[(pressed)]</code>.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class HostSection {
  protected readonly snippets = diSnippets;
}
