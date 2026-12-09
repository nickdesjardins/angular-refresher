import { Location } from '@angular/common';
import { Component, computed, DOCUMENT, inject, VERSION } from '@angular/core';
import { EventPhase } from '@angular/core/primitives/event-dispatch';
import { Router, RouterOutlet } from '@angular/router';
import { focusHeadingOnNavigation } from './core/a11y/route-focus';
import { SideNav } from './core/layout/side-nav';

/**
 * Root component: the application shell (skip link, navigation, <main>, footer).
 *
 * THEN (older Angular): declared in AppModule.declarations and bootstrapped through the module,
 * with Zone.js re-checking the whole component tree after every click, timer and XHR.
 *
 * NOW (Angular 22): a standalone component (the default, so there is no `standalone: true`) that
 * lists the directives/components its template uses in `imports`. Change detection is OnPush by
 * default and the app is zoneless, so a view refreshes only when a signal it reads changes, an
 * input changes or one of its template event listeners fires.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, SideNav],
  templateUrl: './app.html',
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  /** The running framework version, read from @angular/core at runtime. */
  protected readonly angularVersion = VERSION.full;

  /**
   * Current page URL + "#main-content". The server renders e.g. "/signals#main-content", so a click
   * made before hydration jumps within the page. A bare "#main-content" resolves against
   * <base href> and loads the home page. prepareExternalUrl() puts the base href in front, so the
   * link still works when the app is served from a sub-path (GitHub Pages: "/<repo>/signals").
   * Reading lastSuccessfulNavigation() only re-evaluates the href after each navigation.
   */
  protected readonly skipHref = computed(() => {
    this.router.lastSuccessfulNavigation();
    return this.location.prepareExternalUrl(this.location.path()) + '#main-content';
  });

  constructor() {
    // An "inject helper" (see route-focus.ts): must be called inside an injection context.
    focusHeadingOnNavigation();
  }

  /**
   * After hydration the link moves focus itself: no URL change, no router navigation.
   * A click made before hydration is replayed later. By then the browser has already followed the
   * server-rendered href to <main>, and preventDefault() throws on a replayed event. So do nothing:
   * focusing again could pull focus back from wherever the user has moved since.
   */
  protected skipToMain(event: Event): void {
    if (event.eventPhase === EventPhase.REPLAY) {
      return;
    }
    event.preventDefault();
    this.document.getElementById('main-content')?.focus();
  }
}
