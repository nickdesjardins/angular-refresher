import {
  ApplicationConfig,
  inject,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import {
  isActive,
  IsActiveMatchOptions,
  provideRouter,
  Router,
  TitleStrategy,
  ViewTransitionInfo,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';

import { routes } from './app.routes';
import { PageTitleStrategy } from './core/a11y/page-title-strategy';
import { authTokenInterceptor } from './core/http/auth-token-interceptor';
import { fakeBackendInterceptor } from './core/http/fake-backend-interceptor';
import { loggingInterceptor } from './core/http/logging-interceptor';
import { retryInterceptor } from './core/http/retry-interceptor';
import { unauthorizedInterceptor } from './core/http/unauthorized-interceptor';

/**
 * Application-wide providers: the standalone replacement for the root NgModule's
 * `imports: [BrowserModule, HttpModule, RouterModule.forRoot(routes)]` and `providers: [...]`.
 *
 * Each `provideX()` function registers one capability, and optional `withY()` feature functions
 * configure it. Unused features are tree-shaken out of the bundle.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    // Report uncaught errors and unhandled promise rejections to Angular's ErrorHandler.
    provideBrowserGlobalErrorListeners(),

    // Zoneless change detection has been the default since v21 (zone.js isn't even installed).
    // It is listed explicitly so this file documents how the app works;
    // `provideZoneChangeDetection()` would opt back into Zone.js.
    provideZonelessChangeDetection(),

    provideRouter(
      routes,
      // Route params, query params, static data and resolver results are bound to matching
      // component `input()`s. THEN: inject ActivatedRoute and subscribe to paramMap.
      withComponentInputBinding(),
      // Scroll to the top on navigation and honour #fragment links. Same-page navigations that
      // only change query params opt out with { scroll: 'manual' }
      // (see features/routing/pages/feature-list.ts).
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      // Animate route changes with the browser's View Transitions API where supported
      // (disabled for users who prefer reduced motion; see styles.css). Same-page navigations
      // are not animated (see skipSamePageTransitions below).
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: skipSamePageTransitions,
      }),
    ),

    // "Page title · Angular 22 Refresher" for every route (WCAG 2.4.2).
    { provide: TitleStrategy, useClass: PageTitleStrategy },

    // HttpClient is provided in the root injector automatically in v22; provideHttpClient() is
    // only needed to *configure* it. The fetch backend is now the default (withFetch() is
    // deprecated). Interceptors run in this order for requests, and in reverse for responses:
    //   auth header → logging → 401 handling → retry → fake backend (answers /api/* itself)
    provideHttpClient(
      withInterceptors([
        authTokenInterceptor,
        loggingInterceptor,
        unauthorizedInterceptor,
        retryInterceptor,
        fakeBackendInterceptor,
      ]),
    ),

    // Server-rendered/prerendered HTML is reused ("hydrated") instead of being re-created, and
    // clicks made before the JavaScript has loaded are replayed afterwards. Event replay already
    // comes with incremental hydration (the default since v22); withEventReplay() is listed so
    // this file documents how the app works.
    provideClientHydration(withEventReplay()),
  ],
};

/** Same path; only the query string or #fragment may differ. */
const SAME_PAGE: IsActiveMatchOptions = {
  paths: 'exact',
  matrixParams: 'exact',
  queryParams: 'ignored',
  fragment: 'ignored',
};

/**
 * The router calls this right after starting each view transition, in an injection context, so
 * inject() works. When the navigation stays on the current page (search boxes and filters that
 * write query params, #fragment links), the cross-fade is skipped; the DOM still updates.
 * isActive() compares the target with the last successful navigation: the page on screen.
 */
function skipSamePageTransitions({ transition }: ViewTransitionInfo): void {
  const router = inject(Router);
  const target = router.currentNavigation()?.finalUrl;
  if (target && isActive(target, router, SAME_PAGE)()) {
    transition.skipTransition();
  }
}
