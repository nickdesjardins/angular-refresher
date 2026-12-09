import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { InjectionContextLab } from './injection-context-lab';

@Component({
  selector: 'app-inject-section',
  imports: [Callout, CodeBlock, DemoSection, InjectionContextLab, ThenNow],
  template: `
    <app-demo-section
      sectionId="inject"
      heading="inject() everywhere"
      summary="Components, directives, services and plain helper functions all ask for dependencies the same way: by calling inject() while Angular is creating something."
    >
      <app-then-now
        heading="Constructor injection became inject()"
        [thenCode]="snippets.injectThen"
        [nowCode]="snippets.injectNow"
        thenCaption="counter.service.ts, app.module.ts"
        nowCaption="counters.ts, counter-panel.ts"
      >
        <p>
          In older Angular versions a class listed its dependencies as constructor parameters and
          the injector matched them by type. Until v6 every service also had to be listed in a
          <code class="code-inline">providers</code> array, usually an NgModule's, before anything
          could inject it.
        </p>
        <p>
          Now <code class="code-inline">inject(Token)</code> asks the current injector directly while
          Angular creates the class, so a field initializer is enough: no constructor, no
          <code class="code-inline">super(...)</code> plumbing in subclasses, and services can use it
          too. <code class="code-inline">&#64;Service()</code> registers the class with the root
          injector by itself. The <code class="code-inline">ng generate &#64;angular/core:inject</code>
          migration converts existing constructors.
        </p>
      </app-then-now>

      <app-code-block caption="Injection contexts: where inject() works" [code]="snippets.injectionContexts" />

      <app-injection-context-lab />

      <app-callout kind="tip" heading="Write inject helpers for lookups you repeat">
        <p>
          <code class="code-inline">injectCounter()</code> is a plain function that calls
          <code class="code-inline">inject()</code>: it returns the nearest ScopedCounter if a
          component above provides one, and the root counter otherwise. It starts with
          <code class="code-inline">assertInInjectionContext(injectCounter)</code>, so calling it
          from the wrong place throws NG0203 before any lookup runs. In a development build the
          error message then names <code class="code-inline">injectCounter()</code> instead of the
          ScopedCounter token used inside it; production builds keep only the code.
        </p>
      </app-callout>
    </app-demo-section>
  `,
})
export class InjectSection {
  protected readonly snippets = diSnippets;
}
