import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  Event,
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationSkipped,
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { filter, map, of, switchMap, timer } from 'rxjs';
import { ActivityLogPanel } from '../../core/activity-log/activity-log-panel';
import { LogSource } from '../../core/activity-log/activity-log';
import { Callout } from '../../shared/ui/callout';
import { DemoSection } from '../../shared/ui/demo-section';
import { PageHeader } from '../../shared/ui/page-header';
import { RoutingThenNow } from './concepts/routing-then-now';
import { InterceptorChain } from './http-lab/interceptor-chain';
import { InterceptorPanel } from './http-lab/interceptor-panel';
import { LAB_PATHS } from './lab-paths';
import { logRouterEvents } from './router-event-log';

/** Navigations shorter than this never show the "waiting" hint, so fast ones don't flicker. */
const PENDING_HINT_DELAY_MS = 150;

const LAB_LINKS = [
  { path: LAB_PATHS.features, label: 'Feature catalogue', shows: 'query params · resolver' },
  { path: LAB_PATHS.admin, label: 'Admin area', shows: 'canMatch · canActivate' },
  { path: LAB_PATHS.login, label: 'Sign in', shows: 'returnUrl · Signal Forms' },
  { path: LAB_PATHS.editor, label: 'Draft editor', shows: 'canDeactivate' },
] as const;

function isNavigationFinished(event: Event): boolean {
  return (
    event instanceof NavigationEnd ||
    event instanceof NavigationCancel ||
    event instanceof NavigationError ||
    event instanceof NavigationSkipped
  );
}

/**
 * The parent of every /routing child route: page header, lab navigation, a nested
 * <router-outlet>, the interceptor control panel, the live logs and the explanations.
 *
 * It stays alive while you move between child routes, so the control panel and the logs are
 * visible on every page of the lab.
 */
@Component({
  selector: 'app-routing-lab',
  imports: [
    ActivityLogPanel,
    Callout,
    DemoSection,
    InterceptorChain,
    InterceptorPanel,
    PageHeader,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    RoutingThenNow,
  ],
  template: `
    <app-page-header heading="Routing, Guards, Resolvers & Interceptors" eyebrow="Lab 4">
      <p>
        In older Angular this meant <code class="code-inline">RouterModule.forRoot()</code>, guard and resolver
        classes listed as providers, <code class="code-inline">ActivatedRoute</code> subscriptions for every param,
        and <code class="code-inline">HTTP_INTERCEPTORS</code> classes. Today routes are plain arrays
        passed to <code class="code-inline">provideRouter()</code>; guards, resolvers and interceptors are functions
        that call <code class="code-inline">inject()</code>; and, with
        <code class="code-inline">withComponentInputBinding()</code>, route data arrives as component inputs.
      </p>
      <p>
        The box below is a small app with real child routes, guards and resolvers, and every request goes
        through this app's interceptor chain. Two live logs show them run.
      </p>
    </app-page-header>

    <app-demo-section
      heading="Live routing demo"
      sectionId="demo"
      summary="Each link below is a lazy-loaded child route of /routing, rendered by a nested router-outlet. Watch the router log as you click."
    >
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div class="min-w-0">
          <nav aria-label="Routing lab">
            <ul class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              @for (link of links; track link.path) {
                <li>
                  <a
                    class="block h-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 hover:bg-slate-50"
                    routerLinkActive="border-violet-700! bg-violet-50! text-violet-900!"
                    ariaCurrentWhenActive="page"
                    [routerLink]="link.path"
                  >
                    <span class="block text-sm font-semibold">{{ link.label }}</span>
                    <span class="block text-xs text-slate-600">{{ link.shows }}</span>
                  </a>
                </li>
              }
            </ul>
          </nav>

          <p role="status" class="mt-3 min-h-5 text-sm text-slate-700">
            @if (pendingUrl(); as url) {
              <span class="inline-flex flex-wrap items-center gap-2">
                <span aria-hidden="true" class="size-2 animate-pulse rounded-full bg-violet-700"></span>
                Navigating to <code class="code-inline">{{ url }}</code>: the router is waiting for guards and
                resolvers.
              </span>
            }
          </p>

          <div class="panel mt-2 min-h-72">
            <router-outlet />
          </div>
        </div>

        <div class="space-y-2">
          <app-activity-log-panel
            heading="Router, guard & resolver log"
            maxHeight="36rem"
            emptyText="Navigate in the lab to see router events, guard decisions and resolver activity."
            [sources]="routerSources"
          />
          <p class="text-xs text-slate-600">
            Router events are logged from the moment this lab component exists, so the navigation that opened
            the lab only shows its final events.
          </p>
        </div>
      </div>

      <app-callout kind="tip" heading="Things to try">
        <ul class="list-disc space-y-1 pl-5">
          <li>
            Signed out, open <strong>Admin area</strong>: <code class="code-inline">authGuard</code> redirects to the
            login page with a <code class="code-inline">returnUrl</code>. Sign in as a viewer and you are sent back
            (the API answers 403); sign in as an admin to match the admin-only route and see the stats.
          </li>
          <li>
            Open a feature and click <strong>Next</strong> a few times: the resolver runs each time while the
            component instance stays the same.
          </li>
          <li>
            Set the latency to 2000 ms below, then open a feature: the old page stays until the resolver is done.
          </li>
          <li>
            In the <strong>Draft editor</strong>, change the text, then click another link: the navigation waits for
            your answer.
          </li>
          <li>
            On the admin page, click <strong>Expire session</strong> below, then <strong>Reload stats</strong>: 401,
            and the interceptor signs you out.
          </li>
        </ul>
      </app-callout>
    </app-demo-section>

    <app-demo-section
      heading="Interceptor control panel"
      sectionId="interceptors"
      summary="These controls feed the functional interceptors registered in app.config.ts. Every request in the app passes through them and appears in the HTTP log."
    >
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <app-interceptor-panel class="min-w-0" />
        <app-activity-log-panel
          heading="HTTP & server log"
          maxHeight="40rem"
          emptyText="Send a request or open a lab page to see the interceptors at work."
          [sources]="httpSources"
        />
      </div>
    </app-demo-section>

    <app-demo-section
      heading="How the interceptor chain works"
      sectionId="interceptor-chain"
      summary="One ordered list of functions, applied to every HttpClient and httpResource request."
    >
      <app-interceptor-chain />
    </app-demo-section>

    <app-demo-section
      heading="Then vs now: routing"
      sectionId="then-vs-now"
      summary="How the router APIs used in this lab looked in older Angular versions, next to the code above."
    >
      <app-routing-then-now />
    </app-demo-section>
  `,
})
export class RoutingLab {
  private readonly router = inject(Router);

  protected readonly links = LAB_LINKS;
  protected readonly routerSources: readonly LogSource[] = ['router', 'guard', 'resolver'];
  protected readonly httpSources: readonly LogSource[] = ['http', 'server'];

  /**
   * The URL of a navigation that has been pending for a moment (guards and resolvers can take a
   * while, e.g. the resolver waiting for the simulated latency), or null.
   *
   * Router.events is an Observable, and "show it only after 150 ms" is a time-based rule: a good
   * fit for RxJS. toSignal() turns the result into a signal for the template and unsubscribes
   * when this component is destroyed.
   */
  protected readonly pendingUrl = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationStart || isNavigationFinished(event)),
      switchMap((event) =>
        event instanceof NavigationStart ? timer(PENDING_HINT_DELAY_MS).pipe(map(() => event.url)) : of(null),
      ),
    ),
    { initialValue: null },
  );

  constructor() {
    logRouterEvents();
  }
}
