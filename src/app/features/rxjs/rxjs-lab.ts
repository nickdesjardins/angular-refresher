import { Component } from '@angular/core';
import { PageHeader } from '../../shared/ui/page-header';
import { BridgeSection } from './bridge/bridge-section';
import { EventsSection } from './events/events-section';
import { FlatteningSection } from './flattening/flattening-section';
import { ResourcesSection } from './resources/resources-section';
import { SearchSection } from './search/search-section';
import { SignalsFirstSection } from './signals-first/signals-first-section';

/**
 * Lab 5, route `/rxjs` (client-rendered). Each section is its own component; this page only
 * orders them. No request is sent on load: every HTTP demo waits for user input.
 */
@Component({
  selector: 'app-rxjs-lab',
  imports: [
    BridgeSection,
    EventsSection,
    FlatteningSection,
    PageHeader,
    ResourcesSection,
    SearchSection,
    SignalsFirstSection,
  ],
  template: `
    <app-page-header heading="RxJS Interop & Async Data" eyebrow="Lab 5">
      <p>
        Older Angular used RxJS for nearly everything: HTTP, component state, cleanup. In Angular 22, signals hold
        state and resources load data, while RxJS keeps the jobs it is best at: events spread over time,
        debouncing and cancellation. This lab shows where each fits and how they connect with
        <code class="code-inline">toSignal()</code> and <code class="code-inline">toObservable()</code>.
      </p>
    </app-page-header>

    <app-search-section />
    <app-resources-section />
    <app-flattening-section />
    <app-events-section />
    <app-bridge-section />
    <app-signals-first-section />
  `,
})
export class RxjsLab {}
