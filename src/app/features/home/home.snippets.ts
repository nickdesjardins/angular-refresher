/**
 * Code samples shown on the overview page. They are TypeScript strings (rendered by
 * <app-code-block>) because Angular templates would parse `@`, `{` and `}` in sample code.
 *
 * - BOOT_*: mirrors of this project's real entry and config files (comments trimmed).
 * - *_THEN: older Angular code. Legacy APIs (NgModule, structural directives, decorator inputs,
 *   constructor injection, zone.js...) appear ONLY inside these strings, never as live code.
 * - Everything else mirrors code that runs on this page.
 */

// ---------------------------------------------------------------------------------------------
// The real files (keep in sync with src/main.ts, src/app/app.config.ts, ...)
// ---------------------------------------------------------------------------------------------

export const BOOT_MAIN = `
  // Browser entry point. No root NgModule: the root component plus a list of providers.
  // zone.js is not loaded at all (zoneless is the default since v21).
  import { bootstrapApplication } from '@angular/platform-browser';
  import { appConfig } from './app/app.config';
  import { App } from './app/app';

  bootstrapApplication(App, appConfig).catch((err: unknown) => console.error(err));
`;

export const BOOT_APP_CONFIG = `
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

  // The standalone replacement for the root NgModule's imports and providers.
  export const appConfig: ApplicationConfig = {
    providers: [
      // Report uncaught errors and unhandled promise rejections to Angular's ErrorHandler.
      provideBrowserGlobalErrorListeners(),

      // The default since v21; listed so this file documents how the app works.
      provideZonelessChangeDetection(),

      provideRouter(
        routes,
        // Route params, query params, data and resolver results arrive as component input()s.
        withComponentInputBinding(),
        withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
        // Animated route changes, except same-page ones (see the function below).
        withViewTransitions({
          skipInitialTransition: true,
          onViewTransitionCreated: skipSamePageTransitions,
        }),
      ),

      // "Page title · Angular 22 Refresher" for every route.
      { provide: TitleStrategy, useClass: PageTitleStrategy },

      // HttpClient itself is provided in root automatically; this call configures it.
      // Requests pass the interceptors in this order (responses in reverse).
      provideHttpClient(
        withInterceptors([
          authTokenInterceptor,
          loggingInterceptor,
          unauthorizedInterceptor,
          retryInterceptor,
          fakeBackendInterceptor,
        ]),
      ),

      // Reuse the server-rendered DOM, and replay clicks made before the JavaScript loaded.
      // Event replay comes with incremental hydration (default since v22); listed so this file
      // documents how the app works.
      provideClientHydration(withEventReplay()),
    ],
  };

  // Same path; only the query string or #fragment may differ.
  const SAME_PAGE: IsActiveMatchOptions = {
    paths: 'exact',
    matrixParams: 'exact',
    queryParams: 'ignored',
    fragment: 'ignored',
  };

  // Runs in an injection context. Filters, search boxes and #fragment links stay on the
  // same page, so they skip the cross-fade (the DOM still updates).
  function skipSamePageTransitions({ transition }: ViewTransitionInfo): void {
    const router = inject(Router);
    const target = router.currentNavigation()?.finalUrl;
    if (target && isActive(target, router, SAME_PAGE)()) {
      transition.skipTransition();
    }
  }
`;

export const BOOT_APP_ROUTES = `
  import { Routes } from '@angular/router';

  // Every feature is lazy: each import() becomes a separate chunk, downloaded on first visit.
  export const routes: Routes = [
    {
      path: '',
      title: 'Big-Picture Overview',
      loadComponent: () => import('./features/home/home').then((m) => m.Home),
    },
    {
      path: 'signals',
      title: 'Signals & State Lab',
      loadComponent: () => import('./features/signals/signals-lab').then((m) => m.SignalsLab),
    },
    {
      path: 'control-flow',
      title: 'Control Flow & Deferrable Views',
      loadComponent: () =>
        import('./features/control-flow/control-flow-lab').then((m) => m.ControlFlowLab),
    },
    {
      path: 'forms',
      title: 'Forms Lab: Signal Forms & Reactive Forms',
      loadComponent: () => import('./features/forms/forms-lab').then((m) => m.FormsLab),
    },
    {
      path: 'routing',
      title: 'Routing, Guards, Resolvers & Interceptors',
      loadChildren: () =>
        import('./features/routing/routing.routes').then((m) => m.ROUTING_LAB_ROUTES),
    },
    {
      path: 'rxjs',
      title: 'RxJS Interop & Async Data',
      loadComponent: () => import('./features/rxjs/rxjs-lab').then((m) => m.RxjsLab),
    },
    {
      path: 'di',
      title: 'Dependency Injection & Styling',
      loadComponent: () => import('./features/di/di-lab').then((m) => m.DiLab),
    },
    {
      path: 'then-vs-now',
      title: 'Then → Now Cheat Sheet',
      loadComponent: () => import('./features/reference/then-vs-now').then((m) => m.ThenVsNow),
    },
    {
      path: 'testing',
      title: 'Testing Guide',
      loadComponent: () => import('./features/reference/testing-guide').then((m) => m.TestingGuide),
    },
    {
      path: '**',
      title: 'Page Not Found',
      loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
    },
  ];
`;

export const BOOT_SERVER_ROUTES = `
  import { RenderMode, ServerRoute } from '@angular/ssr';

  // How each URL is rendered by the Node server. Prerender = HTML generated at BUILD time,
  // Server = per REQUEST, Client = the browser renders it (classic SPA).
  // The Routing and RxJS labs depend on the in-browser session and live logs, so they are
  // client-rendered; the other pages are the same for every visitor and are prerendered.
  // Any other URL is the NotFound page, rendered per request so it can return HTTP 404.
  export const serverRoutes: ServerRoute[] = [
    { path: 'routing', renderMode: RenderMode.Client },
    { path: 'routing/**', renderMode: RenderMode.Client },
    { path: 'rxjs', renderMode: RenderMode.Client },
    { path: '', renderMode: RenderMode.Prerender },
    { path: 'signals', renderMode: RenderMode.Prerender },
    { path: 'control-flow', renderMode: RenderMode.Prerender },
    { path: 'forms', renderMode: RenderMode.Prerender },
    { path: 'di', renderMode: RenderMode.Prerender },
    { path: 'then-vs-now', renderMode: RenderMode.Prerender },
    { path: 'testing', renderMode: RenderMode.Prerender },
    { path: '**', renderMode: RenderMode.Server },
  ];
`;

export const BOOT_MAIN_SERVER = `
  import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';
  import { App } from './app/app';
  import { config } from './app/app.config.server';

  const bootstrap = (context: BootstrapContext) =>
      bootstrapApplication(App, config, context);

  export default bootstrap;
`;

export const BOOT_APP_CONFIG_SERVER = `
  import { mergeApplicationConfig, ApplicationConfig } from '@angular/core';
  import { provideServerRendering, withRoutes } from '@angular/ssr';
  import { appConfig } from './app.config';
  import { serverRoutes } from './app.routes.server';

  // Server-only providers, merged on top of the browser config: the same routes,
  // interceptors and services run in both environments.
  const serverConfig: ApplicationConfig = {
    providers: [provideServerRendering(withRoutes(serverRoutes))],
  };

  export const config = mergeApplicationConfig(appConfig, serverConfig);
`;

// ---------------------------------------------------------------------------------------------
// Then / Now comparisons
// ---------------------------------------------------------------------------------------------

export const BOOTSTRAP_THEN = `
  // app.module.ts: one root module wires up the whole app
  import { NgModule } from '@angular/core';
  import { BrowserModule } from '@angular/platform-browser';
  import { HttpModule } from '@angular/http';
  import { RouterModule } from '@angular/router';
  import { AppComponent } from './app.component';
  import { ActivityLogService } from './activity-log.service';
  import { AuthService } from './auth.service';
  import { routes } from './app.routes';

  @NgModule({
    declarations: [AppComponent /* ...and every other component, directive and pipe */],
    imports: [BrowserModule, HttpModule, RouterModule.forRoot(routes)],
    providers: [ActivityLogService, AuthService],
    bootstrap: [AppComponent],
  })
  export class AppModule {}

  // main.ts
  import { enableProdMode } from '@angular/core';
  import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
  import { AppModule } from './app/app.module';
  import { environment } from './environments/environment';

  if (environment.production) {
    enableProdMode();
  }

  platformBrowserDynamic().bootstrapModule(AppModule);
`;

export const BOOTSTRAP_NOW = `
  // main.ts: the root component plus a config object
  bootstrapApplication(App, appConfig).catch((err: unknown) => console.error(err));

  // app.config.ts (abridged): capabilities are provider functions, not module imports
  export const appConfig: ApplicationConfig = {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideZonelessChangeDetection(),
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(withInterceptors([authTokenInterceptor /* , ... */])),
      provideClientHydration(withEventReplay()),
    ],
  };

  // Services register themselves: no providers entry needed.
  @Service()
  export class ActivityLog {
    /* ... */
  }
`;

export const STANDALONE_THEN = `
  // product-list.component.ts: only usable once an NgModule declares it
  @Component({
    selector: 'app-product-list',
    template: \`
      <app-product-card *ngFor="let p of products" [product]="p"></app-product-card>
    \`,
  })
  export class ProductListComponent {
    @Input() products: Product[];
  }

  // products.module.ts: the template can use only what this module declares or imports
  @NgModule({
    declarations: [ProductListComponent, ProductCardComponent, PricePipe],
    imports: [CommonModule], // *ngFor, *ngIf, the built-in pipes...
    exports: [ProductListComponent], // so other modules can use <app-product-list>
  })
  export class ProductsModule {}
`;

export const STANDALONE_NOW = `
  // product-list.ts: standalone by default; it lists exactly what its own template uses
  @Component({
    selector: 'app-product-list',
    imports: [ProductCard], // ProductCard imports the PricePipe it uses itself
    template: \`
      @for (p of products(); track p.id) {
        <app-product-card [product]="p" />
      }
    \`,
  })
  export class ProductList {
    readonly products = input.required<Product[]>();
  }
`;

export const CHANGE_DETECTION_THEN = `
  // polyfills.ts
  import 'zone.js/dist/zone'; // patches setTimeout, Promise, XHR, addEventListener...

  // clock.component.ts
  @Component({
    selector: 'app-clock',
    template: '<p>{{ seconds }} s</p>',
    // ChangeDetectionStrategy.Default: checked on every tick
  })
  export class ClockComponent implements OnInit, OnDestroy {
    seconds = 0;
    pointerX = 0;
    private timer: number;
    private onMove = (e: MouseEvent) => (this.pointerX = e.clientX);

    constructor(private zone: NgZone) {}

    ngOnInit() {
      // zone.js sees the callback run, then Angular calls ApplicationRef.tick():
      // the WHOLE component tree is checked, top to bottom, every second.
      this.timer = setInterval(() => this.seconds++, 1000);

      // Performance escape hatch: mousemove fires constantly and must NOT trigger ticks
      this.zone.runOutsideAngular(() => window.addEventListener('mousemove', this.onMove));
    }

    ngOnDestroy() {
      clearInterval(this.timer);
      window.removeEventListener('mousemove', this.onMove);
    }
  }
`;

export const CHANGE_DETECTION_NOW = `
  // app.config.ts: no zone.js anywhere
  provideZonelessChangeDetection(),

  // clock.ts: OnPush is the default, so there is nothing to configure
  @Component({
    selector: 'app-clock',
    template: '<p>{{ seconds() }} s</p>',
  })
  export class Clock {
    protected readonly seconds = signal(0);
    private readonly destroyRef = inject(DestroyRef);

    constructor() {
      // Browser only: afterNextRender never runs during server rendering.
      afterNextRender(() => {
        const id = setInterval(() => this.seconds.update((s) => s + 1), 1000);
        this.destroyRef.onDestroy(() => clearInterval(id));
      });
    }
  }
  // The signal write marks just this view for refresh and schedules a render.
  // A plain field (this.seconds++) would change in memory, but the screen would not follow
  // until something else happened to refresh this view.
`;

export const TOOLING_THEN = `
  // .angular-cli.json (Angular CLI 1.x); webpack ran hidden underneath
  {
    "project": { "name": "shop" },
    "apps": [{
      "root": "src",
      "outDir": "dist",
      "main": "main.ts",
      "polyfills": "polyfills.ts",
      "test": "test.ts",
      "styles": ["styles.css"],
      "environmentSource": "environments/environment.ts",
      "environments": {
        "dev": "environments/environment.ts",
        "prod": "environments/environment.prod.ts"
      }
    }],
    "test": { "karma": { "config": "./karma.conf.js" } },
    "e2e": { "protractor": { "config": "./protractor.conf.js" } }
  }

  # Commands
  ng serve          # webpack dev server
  ng build --prod   # optimised build; development was the default
  ng test           # Karma starts Chrome and runs Jasmine specs
  ng e2e            # Protractor end-to-end tests
`;

export const TOOLING_NOW = `
  // angular.json (excerpt from this project)
  "build": {
    "builder": "@angular/build:application",   // esbuild
    "options": {
      "browser": "src/main.ts",
      "server": "src/main.server.ts",
      "outputMode": "server",                    // browser + server bundles, prerendered pages
      "ssr": { "entry": "src/server.ts" }
    },
    "defaultConfiguration": "production"
  },
  "serve": { "builder": "@angular/build:dev-server" },  // Vite, hot module replacement
  "test": {
    "builder": "@angular/build:unit-test",       // Vitest (jsdom in this project)
    "options": { "runnerConfig": true }          // + vitest-base.config.mts (a longer test timeout)
  }

  # Commands
  ng serve                  # dev server
  ng build                  # production is the default configuration
  ng test                   # Vitest, watch mode in a terminal
  ng test --watch=false     # single run, e.g. in CI
`;

// ---------------------------------------------------------------------------------------------
// Routing at a glance
// ---------------------------------------------------------------------------------------------

export const ROUTING_LAZY = `
  // app.routes.ts (excerpt). THEN: loadChildren: './admin/admin.module#AdminModule'
  export const routes: Routes = [
    {
      path: '',
      title: 'Big-Picture Overview',
      // One standalone component, in its own chunk
      loadComponent: () => import('./features/home/home').then((m) => m.Home),
    },
    {
      path: 'routing',
      title: 'Routing, Guards, Resolvers & Interceptors',
      // A plain Routes array with the lab's child routes
      loadChildren: () =>
        import('./features/routing/routing.routes').then((m) => m.ROUTING_LAB_ROUTES),
    },
  ];
`;

export const ROUTING_FUNCTIONS = `
  // A guard is a function. The router calls it in an injection context, so inject() works.
  export const authGuard: CanActivateFn = (route, state) =>
    inject(AuthStore).isLoggedIn()
      ? true
      : inject(Router).createUrlTree(['/routing/login'], {
          queryParams: { returnUrl: state.url },
        });

  // A resolver is a function too; the router waits for it before activating the route.
  export const featureResolver: ResolveFn<AngularFeature> = (route) =>
    inject(HttpClient).get<AngularFeature>(\`/api/features/\${route.paramMap.get('id')}\`);

  // Wiring them up
  {
    path: 'features/:id',
    resolve: { feature: featureResolver },
    canActivate: [authGuard],
    loadComponent: () => import('./feature-detail').then((m) => m.FeatureDetail),
  }
`;

export const ROUTING_INPUTS = `
  // app.config.ts
  provideRouter(routes, withComponentInputBinding()),

  // feature-detail.ts: the :id param and the resolved data arrive as inputs
  export class FeatureDetail {
    readonly id = input.required<string>();
    readonly feature = input.required<AngularFeature>();
  }

  // THEN: constructor(private route: ActivatedRoute) {}
  //       ngOnInit() { this.route.params.subscribe((p) => (this.id = p['id'])); }
`;

// ---------------------------------------------------------------------------------------------
// Code behind the live demos on this page (abridged mirrors)
// ---------------------------------------------------------------------------------------------

export const INJECTOR_DEMO_CODE = `
  // click-counter.ts: NOT auto-provided; a component must list it in providers
  @Service({ autoProvided: false })
  export class ClickCounter {
    private readonly log = inject(ActivityLog);
    private readonly _count = signal(0);
    readonly count = this._count.asReadonly();

    increment(): void {
      this._count.update((n) => n + 1);
      this.log.add('di', \`ClickCounter (element injector): count = \${this._count()}\`);
    }
  }

  // injector-demo.ts
  @Component({
    selector: 'app-injector-demo',
    providers: [ClickCounter], // element injector: one instance per <app-injector-demo>
    template: '...',
  })
  export class InjectorDemo {
    protected readonly auth = inject(AuthStore); // root singleton
    protected readonly log = inject(ActivityLog); // root singleton
    protected readonly counter = inject(ClickCounter); // this component's own instance
  }
`;

export const REACTIVE_GRAPH_CODE = `
  // reactive-graph-demo.ts (abridged)
  protected readonly price = signal(12);
  protected readonly quantity = signal(2);
  protected readonly product = signal('coffee beans');

  // Lazy and memoised: re-runs only when price or quantity changed AND someone reads total().
  protected readonly total = computed(() => this.price() * this.quantity());

  constructor() {
    let previous: number | undefined;
    effect(() => {
      const total = this.total(); // the only tracked read: re-run when total's VALUE changes
      untracked(() => {
        // Side effects go in untracked() so anything they read is not tracked.
        if (previous !== undefined) {
          this.log.add('effect', \`total changed from $\${previous} to $\${total}\`);
        }
      });
      previous = total;
    });
  }
`;

export const TIMER_PROBE_CODE = `
  // timer-probe.ts (abridged): the same timer, three ways to store the result.
  // Each card is its own <app-timer-probe>, so each has its own view.
  readonly mode = input.required<ProbeMode>(); // 'plain' | 'signal' | 'mark-for-check'

  protected fieldCount = 0; // plain field: invisible to Angular
  protected readonly signalCount = signal(0);
  private readonly cdr = inject(ChangeDetectorRef);

  protected start(): void {
    // Called from a (click) handler, never from the constructor: the page is prerendered.
    const id = setTimeout(() => {
      this.timers.delete(id);
      this.onTimer();
    }, PROBE_DELAY_MS); // 1000 ms
    this.timers.add(id); // cleared in DestroyRef.onDestroy()
  }

  private onTimer(): void {
    switch (this.mode()) {
      case 'plain':
        this.fieldCount++; // changes in memory; the view is never told
        break;
      case 'signal':
        this.signalCount.update((n) => n + 1); // the template reads it: this view is marked dirty
        break;
      case 'mark-for-check':
        this.fieldCount++;
        this.cdr.markForCheck(); // mark dirty AND schedule a render (zoneless)
        break;
    }
  }
`;

export const TIMER_PROBE_SPEC = `
  // timer-probe.spec.ts (excerpt). Vitest globals (describe, it, expect, vi) need no import.
  describe('TimerProbe (zoneless change detection)', () => {
    async function setup(mode: ProbeMode) {
      const fixture = TestBed.createComponent(TimerProbe);
      fixture.componentRef.setInput('mode', mode);
      // First render with REAL timers: the zoneless scheduler uses setTimeout too,
      // so whenStable() would never settle while fake timers are installed.
      await fixture.whenStable();
      vi.useFakeTimers();

      const el: HTMLElement = fixture.nativeElement;
      const shownCount = () => el.querySelector('output')?.textContent?.trim().split(/\\s+/).pop();
      const click = (label: string) =>
        Array.from(el.querySelectorAll('button'))
          .find((button) => button.textContent?.includes(label))
          ?.click();
      // Runs the demo's timer, then the render Angular schedules in response.
      const advance = async (ms: number) => {
        await vi.advanceTimersByTimeAsync(ms);
        await vi.advanceTimersByTimeAsync(20);
      };
      return { fixture, shownCount, click, advance };
    }

    afterEach(() => vi.useRealTimers());

    it('plain field: the timer changes the value, but the view is not re-rendered', async () => {
      const { shownCount, click, advance } = await setup('plain');

      click('Start');
      await advance(PROBE_DELAY_MS);

      expect(shownCount()).toBe('0'); // stale: nothing told Angular
      const log = TestBed.inject(ActivityLog).entries();
      expect(log.at(-1)?.message).toContain('fieldCount = 1');

      click('Refresh'); // a template event marks the view for check
      await advance(0);
      expect(shownCount()).toBe('1');
    });

    it('signal: the same timer re-renders the view', async () => {
      const { shownCount, click, advance } = await setup('signal');

      click('Start');
      await advance(PROBE_DELAY_MS);

      expect(shownCount()).toBe('1');
    });
  });
`;
