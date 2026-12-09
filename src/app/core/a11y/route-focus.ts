import { afterNextRender, DOCUMENT, inject, Injector } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * Moves keyboard focus to the new page's heading after client-side navigation (WCAG 2.4.3).
 *
 * In a single-page app the browser doesn't reset focus when the route changes, so a screen-reader
 * user who activates a nav link is left on that link with no hint that the page changed.
 *
 * Target: the LAST element marked `[data-route-focus]` inside <main> (the deepest routed
 * component's heading, e.g. a child route's <h2>), falling back to the first <h1>, then <main>.
 * Focus is NOT moved on the initial page load, when only query params change (filters, search
 * boxes) or when the URL has a #fragment (anchor scrolling handles those).
 *
 * This is an "inject helper": a plain function that calls inject(), so it must run in an
 * injection context (here: the App component's constructor). It is the v14+ alternative to a
 * base class or a service that exists only to be injected.
 */
export function focusHeadingOnNavigation(): void {
  const router = inject(Router);
  const document = inject(DOCUMENT);
  const injector = inject(Injector);
  let previousPath: string | null = null;

  router.events
    .pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(),
    )
    .subscribe((event) => {
      const [pathAndQuery, fragment] = event.urlAfterRedirects.split('#');
      const path = pathAndQuery.split('?')[0];
      const shouldFocus = previousPath !== null && path !== previousPath && !fragment;
      previousPath = path;
      if (!shouldFocus) {
        return;
      }
      // Wait until the newly activated component has rendered. afterNextRender never runs on the
      // server, so this code is SSR-safe.
      afterNextRender(
        () => {
          const main = document.getElementById('main-content');
          const marked = main?.querySelectorAll<HTMLElement>('[data-route-focus]');
          const target =
            (marked && marked.length > 0 ? marked[marked.length - 1] : null) ??
            main?.querySelector<HTMLElement>('h1') ??
            main;
          if (target && !target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1');
          }
          target?.focus();
        },
        { injector },
      );
    });
}
