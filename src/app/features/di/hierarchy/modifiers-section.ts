import { Component } from '@angular/core';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { diSnippets } from '../di.snippets';
import { ResolutionModifiers } from './resolution-modifiers';

@Component({
  selector: 'app-modifiers-section',
  imports: [DemoSection, ResolutionModifiers, ThenNow],
  template: `
    <app-demo-section
      sectionId="modifiers"
      heading="Resolution modifiers: optional, self, skipSelf, host"
      summary="Options passed to inject() change where the lookup starts, where it stops, and what happens when nothing is found."
    >
      <app-resolution-modifiers />

      <app-then-now
        heading="Parameter decorators became inject() options"
        [thenCode]="snippets.modifiersThen"
        [nowCode]="snippets.modifiersNow"
        thenCaption="probe.component.ts"
        nowCaption="resolution-modifiers.ts (simplified)"
      >
        <ul class="list-disc space-y-1 pl-5">
          <li>
            <code class="code-inline">optional: true</code> returns null instead of throwing NG0201
            when no provider is found.
          </li>
          <li>
            <code class="code-inline">self: true</code> only looks at the requesting element's own
            injector. It never walks up, and never reaches the root injector.
          </li>
          <li>
            <code class="code-inline">skipSelf: true</code> starts at the parent, so a component can
            provide a token to its children and still inject its parent's value for the same token.
          </li>
          <li>
            <code class="code-inline">host: true</code> stops at the host component of the template
            the requester is declared in, and on that host it only sees
            <code class="code-inline">viewProviders</code>. It never reaches the root injector either,
            which is why <code class="code-inline">inject(RootCounter, &#123; host: true, optional: true &#125;)</code>
            returns null above even though RootCounter is a root service.
          </li>
        </ul>
      </app-then-now>
    </app-demo-section>
  `,
})
export class ModifiersSection {
  protected readonly snippets = diSnippets;
}
