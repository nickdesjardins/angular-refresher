/**
 * Content of the architecture map. Text fields may mark inline code with `backticks`
 * (rendered by <app-rich-text>).
 */

export type ArchitectureTopicId =
  | 'tooling'
  | 'bootstrapping'
  | 'dependency-injection'
  | 'routing'
  | 'signals'
  | 'change-detection'
  | 'rendering'
  | 'testing';

/** A link to a lab route, or to a section of this page when `fragment` is set (path '/'). */
export interface TopicLink {
  readonly label: string;
  readonly path: string;
  readonly fragment?: string;
}

export interface KeyFile {
  /** Path from the project root. */
  readonly path: string;
  readonly role: string;
}

export interface ArchitectureTopic {
  readonly id: ArchitectureTopicId;
  readonly title: string;
  /** Short line shown on the map button. */
  readonly tagline: string;
  /** Plain-language explanation for someone who last used an older Angular version. */
  readonly summary: string;
  /** How the same job was done in older Angular versions. */
  readonly then: string;
  /** How this piece relates to the others: the "fit together" part. */
  readonly connections: readonly string[];
  readonly files: readonly KeyFile[];
  readonly links: readonly TopicLink[];
}

/** In reading order: build → start → wire up → react → render → verify. */
export const ARCHITECTURE_TOPICS: readonly ArchitectureTopic[] = [
  {
    id: 'tooling',
    title: 'Tooling',
    tagline: 'The CLI builds, serves and tests',
    summary:
      'Everything runs through the Angular CLI and the builders named in `angular.json`. `ng build` uses the esbuild-based application builder: it compiles TypeScript, compiles templates ahead of time, bundles a browser app and a server app, and prerenders static pages. `ng serve` runs a Vite-based dev server with hot module replacement, and `ng test` runs Vitest.',
    then: 'Angular CLI 1.x read `.angular-cli.json` and drove a hidden webpack configuration. `ng build --prod` made the optimised build, `ng test` started Karma + Jasmine in a real browser and `ng e2e` ran Protractor.',
    connections: [
      'Bootstrapping: the build has two entry points, `src/main.ts` for the browser and `src/main.server.ts` for the server.',
      'Rendering: the same `ng build` boots the server bundle to prerender every route marked `RenderMode.Prerender`.',
      'Testing: `ng test` compiles the specs with the same pipeline before Vitest runs them.',
    ],
    files: [
      { path: 'angular.json', role: 'Builders for `build`, `serve` and `test`, budgets, SSR entry.' },
      { path: 'package.json', role: 'Dependencies: no zone.js; Vitest and jsdom for tests.' },
      { path: 'tsconfig.json', role: 'TypeScript and Angular compiler options shared by app and specs.' },
      { path: '.postcssrc.json', role: 'Tailwind CSS v4 wired in through PostCSS.' },
    ],
    links: [
      { label: 'Testing and tooling, on this page', path: '/', fragment: 'testing-and-tooling' },
      { label: 'Then → now cheat sheet', path: '/then-vs-now' },
    ],
  },
  {
    id: 'bootstrapping',
    title: 'Bootstrapping',
    tagline: 'main.ts starts the app with providers',
    summary:
      '`src/main.ts` calls `bootstrapApplication(App, appConfig)`. There is no root NgModule: `App` is a standalone component, and app-wide features are switched on by provider functions listed in `app.config.ts` (`provideRouter()`, `provideHttpClient()`, `provideClientHydration()`, ...). The server has its own entry, `src/main.server.ts`, which boots the same `App` with extra server-only providers merged in.',
    then: '`platformBrowserDynamic().bootstrapModule(AppModule)`. AppModule declared every component and imported `BrowserModule`, `HttpModule` and `RouterModule.forRoot(routes)`, and `polyfills.ts` loaded zone.js before anything else.',
    connections: [
      'Dependency injection: `bootstrapApplication()` creates the root environment injector from `appConfig.providers`.',
      'Routing: `provideRouter(routes)` is just one of those providers.',
      'Rendering: `main.server.ts` boots the very same `App` on the server, so prerendered HTML and the browser app match.',
    ],
    files: [
      { path: 'src/main.ts', role: 'Browser entry point: `bootstrapApplication(App, appConfig)`.' },
      { path: 'src/app/app.config.ts', role: 'App-wide providers: router, HttpClient, hydration, zoneless.' },
      { path: 'src/app/app.ts', role: 'Root component: skip link, navigation, `<router-outlet />`.' },
      { path: 'src/main.server.ts', role: 'Server entry point used for prerendering and SSR.' },
    ],
    links: [
      { label: 'Bootstrapping walk-through, on this page', path: '/', fragment: 'bootstrapping' },
      { label: 'Then → now cheat sheet', path: '/then-vs-now' },
    ],
  },
  {
    id: 'dependency-injection',
    title: 'Dependency injection',
    tagline: 'Injectors hand out services',
    summary:
      'The same hierarchical injectors as in older Angular versions, with lighter syntax: `inject()` instead of constructor parameters, `@Service()` for app-wide singletons that need no registration, `provideX()` functions instead of importing modules, and `providers` on a route or component when you want a scoped instance.',
    then: 'Constructor injection (a `private http: Http` constructor parameter, resolved by its type) and services registered in an NgModule `providers` array. `providedIn: \'root\'` only arrived in Angular 6.',
    connections: [
      'Bootstrapping: the providers in `app.config.ts` fill the root environment injector.',
      'Routing: guards, resolvers and interceptors are functions that call `inject()`; a route with `providers` gets its own injector.',
      'Signals: services such as `ActivityLog` and `AuthStore` expose their state as read-only signals.',
      'Testing: `TestBed.inject()` returns the same singletons, and test `providers` swap in fakes.',
    ],
    files: [
      { path: 'src/app/app.config.ts', role: 'Root providers.' },
      { path: 'src/app/core/activity-log/activity-log.ts', role: '`@Service()` signal store shared by every lab.' },
      { path: 'src/app/core/auth/auth-store.ts', role: '`@Service()` that `inject()`s another service.' },
      {
        path: 'src/app/core/a11y/page-title-strategy.ts',
        role: '`@Injectable()` + `useClass`: the case where `@Service()` does not fit.',
      },
    ],
    links: [
      { label: 'Dependency injection, on this page', path: '/', fragment: 'dependency-injection' },
      { label: 'DI & styling lab', path: '/di' },
    ],
  },
  {
    id: 'routing',
    title: 'Routing',
    tagline: 'URLs map to lazy components',
    summary:
      '`provideRouter(routes, ...features)` replaces `RouterModule.forRoot()`. Every page here is lazy: `loadComponent` imports one standalone component, `loadChildren` imports a plain `Routes` array. Guards and resolvers are plain functions that use `inject()`, and `withComponentInputBinding()` delivers route params, query params and resolved data straight into component inputs.',
    then: '`RouterModule.forRoot(routes)` in AppModule, magic-string lazy routes (`loadChildren: \'./admin/admin.module#AdminModule\'`), guard and resolver classes, and `this.route.params.subscribe(...)` in components.',
    connections: [
      'Dependency injection: guards, resolvers and lazy-loaded components resolve their services through the injector tree.',
      'Rendering: `app.routes.server.ts` decides, per path, whether a page is prerendered, server-rendered or client-rendered.',
      'Change detection: a new route param arrives as a new input value, which marks the routed component for check.',
    ],
    files: [
      { path: 'src/app/app.routes.ts', role: 'Top-level lazy routes and page titles.' },
      { path: 'src/app/features/routing/routing.routes.ts', role: 'Child routes of the Routing lab (`loadChildren`).' },
      { path: 'src/app/core/a11y/page-title-strategy.ts', role: 'Custom `TitleStrategy` for document titles.' },
      { path: 'src/app/core/a11y/route-focus.ts', role: 'Moves keyboard focus to the new page heading.' },
    ],
    links: [
      { label: 'Routing at a glance, on this page', path: '/', fragment: 'routing' },
      { label: 'Routing & HTTP lab', path: '/routing' },
    ],
  },
  {
    id: 'signals',
    title: 'Signals',
    tagline: 'Reactive state that templates read',
    summary:
      'A signal is a value that knows who reads it. `signal()` holds state, `computed()` derives from other signals (lazily, and only recomputing when a dependency changed), `effect()` runs side effects, and `linkedSignal()` is writable state that resets when its source changes. Components declare `input()`, `output()` and `model()`. Templates read a signal by calling it: no subscribe, no unsubscribe. Signal Forms and `resource()` / `httpResource()` are built on the same primitives.',
    then: 'Plain class fields mutated anywhere, plus RxJS `Subject` / `BehaviorSubject` for shared state, with manual `subscribe()` / `unsubscribe()` or the `async` pipe.',
    connections: [
      'Change detection: when a signal read by a template changes, Angular marks exactly that view for refresh.',
      'Dependency injection: a signal store is an ordinary service; inject it wherever it is needed.',
      'Testing: signals are synchronous: set one, read the computed value, assert.',
    ],
    files: [
      {
        path: 'src/app/core/activity-log/activity-log.ts',
        role: 'Private writable signal exposed with `asReadonly()`.',
      },
      { path: 'src/app/core/auth/auth-store.ts', role: '`computed()` token derived from the signed-in user.' },
      {
        path: 'src/app/features/home/reactivity/reactive-graph-demo.ts',
        role: 'This page\'s price × quantity demo.',
      },
    ],
    links: [
      { label: 'Signals and change detection, on this page', path: '/', fragment: 'signals-and-change-detection' },
      { label: 'Signals & state lab', path: '/signals' },
      { label: 'Forms lab (Signal Forms)', path: '/forms' },
      { label: 'RxJS interop & async lab', path: '/rxjs' },
    ],
  },
  {
    id: 'change-detection',
    title: 'Change detection',
    tagline: 'Zoneless: only dirty views refresh',
    summary:
      'zone.js is gone (it is not even installed) and OnPush is the default for every component. Angular refreshes a view when a signal its template reads changes, when one of its inputs changes, when a listener in its template fires, or when `markForCheck()` is called (the `async` pipe does that). A plain field changed in a `setTimeout` callback is simply not noticed. The trade: a few explicit rules instead of re-checking the whole tree after every async event.',
    then: 'zone.js patched `setTimeout`, `Promise`, XHR and `addEventListener`. After every task Angular ran `ApplicationRef.tick()` and checked the whole component tree (`ChangeDetectionStrategy.Default`); OnPush was an opt-in optimisation.',
    connections: [
      'Signals: they are the main way to tell Angular that something changed.',
      'Bootstrapping: `provideZonelessChangeDetection()` in `app.config.ts` (the default since v21).',
      'Rendering: on the server, Angular waits until the app is stable (no pending HTTP request or scheduled render) before writing the HTML.',
    ],
    files: [
      { path: 'src/app/app.config.ts', role: '`provideZonelessChangeDetection()`.' },
      { path: 'src/app/app.ts', role: 'Root component, OnPush by default like every other one.' },
      {
        path: 'src/app/features/home/reactivity/timer-probe.ts',
        role: 'This page\'s proof: plain field vs signal vs `markForCheck()`.',
      },
    ],
    links: [
      { label: 'Try the zoneless proof, on this page', path: '/', fragment: 'signals-and-change-detection' },
      { label: 'Signals & state lab', path: '/signals' },
    ],
  },
  {
    id: 'rendering',
    title: 'Rendering: SSR & hydration',
    tagline: 'Prerender, hydrate, replay events',
    summary:
      '`ng build` boots the app on the server (`main.server.ts`) and saves the HTML of every route marked `RenderMode.Prerender` in `app.routes.server.ts`; other routes are rendered per request (`Server`) or only in the browser (`Client`). In the browser, `provideClientHydration()` reuses the server-rendered DOM instead of rebuilding it, and event replay (switched on by incremental hydration, the default since v22) records clicks made before the JavaScript has loaded and replays them once the page is hydrated.',
    then: '`@angular/platform-server` could render a page on the server (`renderModuleFactory()`), but the browser app then threw that DOM away and rendered everything again. Prerendering needed custom scripts.',
    connections: [
      'Bootstrapping: the server entry boots the same `App`, with `app.config.server.ts` merged on top of `app.config.ts`.',
      'Routing: render modes are chosen per route path.',
      'Signals & change detection: the first browser render must produce the same HTML as the server, so no random values, timers or browser-only APIs while a page is created.',
    ],
    files: [
      { path: 'src/app/app.routes.server.ts', role: 'Render mode per route.' },
      { path: 'src/app/app.config.server.ts', role: '`provideServerRendering(withRoutes(serverRoutes))`.' },
      { path: 'src/main.server.ts', role: 'Server bootstrap function.' },
      { path: 'src/server.ts', role: 'Express server: static files plus server-side rendering.' },
    ],
    links: [
      { label: 'Route → render mode table, on this page', path: '/', fragment: 'bootstrapping' },
      { label: 'Control flow & @defer lab', path: '/control-flow' },
    ],
  },
  {
    id: 'testing',
    title: 'Testing',
    tagline: 'Vitest + TestBed, zoneless too',
    summary:
      '`ng test` runs Vitest through the `@angular/build:unit-test` builder, in Node with jsdom. TestBed works as before, but zoneless: instead of `fakeAsync()` / `tick()`, tests `await fixture.whenStable()`, call `TestBed.tick()` to flush effects, and use Vitest fake timers. Specs sit next to the file they test.',
    then: 'Karma launched a real browser and ran Jasmine specs; `async()` and `fakeAsync()` relied on zone.js, `fixture.detectChanges()` was called by hand everywhere, and Protractor ran end-to-end tests.',
    connections: [
      'Dependency injection: `TestBed.inject()` and test-level `providers` replace real services with fakes.',
      'Change detection: tests wait for zoneless rendering with `whenStable()` instead of forcing `detectChanges()`.',
      'Tooling: the specs are compiled by the same esbuild pipeline as the app.',
    ],
    files: [
      { path: 'src/app/app.spec.ts', role: 'Component test of the app shell.' },
      { path: 'src/app/core/activity-log/activity-log.spec.ts', role: 'Service test with `TestBed.inject()`.' },
      {
        path: 'src/app/features/home/reactivity/timer-probe.spec.ts',
        role: 'Fake timers + zoneless rendering, used by this page.',
      },
      { path: 'tsconfig.spec.json', role: 'Spec compilation with Vitest globals.' },
      {
        path: 'vitest-base.config.mts',
        role: 'Extra Vitest options, loaded through `runnerConfig` in `angular.json` (here, a longer test timeout).',
      },
    ],
    links: [
      { label: 'Testing and tooling, on this page', path: '/', fragment: 'testing-and-tooling' },
      { label: 'Testing guide', path: '/testing' },
    ],
  },
];
