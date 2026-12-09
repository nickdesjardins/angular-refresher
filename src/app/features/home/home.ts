import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DemoSection } from '../../shared/ui/demo-section';
import { PageHeader } from '../../shared/ui/page-header';
import { uniqueId } from '../../shared/utils/unique-id';
import { ArchitectureMap } from './architecture/architecture-map';
import { BootstrappingSection } from './bootstrapping/bootstrapping-section';
import { HOME_SECTIONS, HOME_TOC } from './home-sections';
import { InjectionSection } from './injection/injection-section';
import { ReactivitySection } from './reactivity/reactivity-section';
import { RoutingSection } from './routing-overview/routing-section';
import { ToolingSection } from './tooling/tooling-section';
import { LabTour } from './tour/lab-tour';

/**
 * The "Big-picture overview" page (route `/`, prerendered at build time).
 *
 * A thin composition root: page header, in-page table of contents, and one child component per
 * section. Each interactive piece owns its own state, so this component has none.
 * Lazy-loaded by app.routes.ts with `loadComponent`, so none of this code is in the initial bundle.
 */
@Component({
  selector: 'app-home',
  imports: [
    ArchitectureMap,
    BootstrappingSection,
    DemoSection,
    InjectionSection,
    LabTour,
    PageHeader,
    ReactivitySection,
    RouterLink,
    RoutingSection,
    ToolingSection,
  ],
  templateUrl: './home.html',
})
export class Home {
  protected readonly sections = HOME_SECTIONS;
  protected readonly toc = HOME_TOC;
  protected readonly tocLabelId = uniqueId('toc-label');
}
