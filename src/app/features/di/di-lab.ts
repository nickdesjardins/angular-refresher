import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageHeader } from '../../shared/ui/page-header';
import { EnvironmentSection } from './hierarchy/environment-section';
import { HierarchySection } from './hierarchy/hierarchy-section';
import { ModifiersSection } from './hierarchy/modifiers-section';
import { ViewProvidersSection } from './hierarchy/view-providers-section';
import { InjectSection } from './injection/inject-section';
import { BindingsSection } from './styling/bindings-section';
import { EncapsulationSection } from './styling/encapsulation-section';
import { HostSection } from './styling/host-section';
import { ThemingSection } from './styling/theming-section';
import { TokensSection } from './tokens/tokens-section';

interface TocLink {
  readonly fragment: string;
  readonly label: string;
}

/** Same order as the sections below; each fragment is a DemoSection's sectionId. */
const TOC: readonly TocLink[] = [
  { fragment: 'inject', label: 'inject() everywhere' },
  { fragment: 'hierarchy', label: 'Root vs component scope' },
  { fragment: 'view-providers', label: 'providers vs viewProviders' },
  { fragment: 'modifiers', label: 'Resolution modifiers' },
  { fragment: 'environment', label: 'Environment injectors' },
  { fragment: 'tokens', label: 'Tokens and factories' },
  { fragment: 'encapsulation', label: 'View encapsulation' },
  { fragment: 'theming', label: ':host and theming' },
  { fragment: 'bindings', label: 'Class and style bindings' },
  { fragment: 'host', label: 'Host bindings' },
];

/**
 * Lab 6: Dependency Injection & Styling (route /di, prerendered at build time).
 *
 * Each section is its own component so this page stays a table of contents. Demos never touch
 * browser APIs while rendering, so the server HTML and the first browser render match.
 */
@Component({
  selector: 'app-di-lab',
  imports: [
    BindingsSection,
    EncapsulationSection,
    EnvironmentSection,
    HierarchySection,
    HostSection,
    InjectSection,
    ModifiersSection,
    PageHeader,
    RouterLink,
    ThemingSection,
    TokensSection,
    ViewProvidersSection,
  ],
  template: `
    <app-page-header heading="Dependency Injection & Styling" eyebrow="Lab 6">
      <p>
        Angular still builds a tree of injectors, but you now reach into it with
        <code class="code-inline">inject()</code> instead of constructor parameters, declare services
        with <code class="code-inline">&#64;Service()</code> instead of registering them in NgModules,
        and style components with scoped CSS, custom properties and plain bindings.
      </p>
      <p>
        Every demo below is live. Instance numbers, resolution results and generated attributes are
        produced by the real dependency injection and styling machinery, not hard-coded.
      </p>
    </app-page-header>

    <nav aria-label="On this page" class="mb-12">
      <p class="text-sm font-semibold text-slate-900">On this page</p>
      <ul class="mt-2 flex flex-wrap gap-2">
        @for (link of toc; track link.fragment) {
          <li>
            <a
              routerLink="/di"
              [fragment]="link.fragment"
              class="inline-block rounded-full border border-slate-300 bg-white px-3 py-1 text-sm font-medium text-violet-800 hover:border-violet-700 hover:bg-violet-50"
            >
              {{ link.label }}
            </a>
          </li>
        }
      </ul>
    </nav>

    <app-inject-section />
    <app-hierarchy-section />
    <app-view-providers-section />
    <app-modifiers-section />
    <app-environment-section />
    <app-tokens-section />
    <app-encapsulation-section />
    <app-theming-section />
    <app-bindings-section />
    <app-host-section />
  `,
})
export class DiLab {
  /**
   * In-page links: the router's anchor scrolling (withInMemoryScrolling in app.config.ts) scrolls
   * to the #fragment element and then focuses it. Each DemoSection with a sectionId renders
   * tabindex="-1", so keyboard and screen-reader users continue from the section, not the link.
   */
  protected readonly toc = TOC;
}
