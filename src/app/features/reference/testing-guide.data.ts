import * as snippets from './testing-guide.snippets';

/** One spec file of the project and what it checks. Paths are relative to the project root. */
export interface SpecFileEntry {
  readonly path: string;
  readonly covers: string;
}

/**
 * Where to find the specs. Each `*.spec.ts` sits next to the file it tests.
 * The list covers every spec in the project: add an entry here whenever a spec is added
 * (foundation first, then the features in navigation order).
 */
export const SPEC_FILE_INDEX: readonly SpecFileEntry[] = [
  {
    path: 'src/app/app.spec.ts',
    covers: 'The app shell: landmarks, the navigation list, the skip link (also under a sub-path base href) and the mobile menu.',
  },
  {
    path: 'src/app/core/a11y/route-focus.spec.ts',
    covers: 'Route-change focus: the new page’s heading (or main) gets focus, except on first load, query-only changes and #fragment links.',
  },
  {
    path: 'src/app/core/activity-log/activity-log-panel.spec.ts',
    covers: 'The ActivityLogPanel component: newest entry first, per-source filtering and clearing, and a focusable live region or named group.',
  },
  {
    path: 'src/app/core/activity-log/activity-log.spec.ts',
    covers: 'The ActivityLog service: adding, clearing and capping entries with immutable updates.',
  },
  {
    path: 'src/app/core/auth/auth-store.spec.ts',
    covers: 'The AuthStore signals: signing in and out, roles, tokens and expired sessions.',
  },
  {
    path: 'src/app/core/http/auth-token-interceptor.spec.ts',
    covers: 'The authTokenInterceptor: the bearer token, expired or not, goes only to same-origin /api/ requests while signed in.',
  },
  {
    path: 'src/app/core/http/fake-api.spec.ts',
    covers: 'The in-memory fake API behind the interceptors: every endpoint and its error codes.',
  },
  {
    path: 'src/app/core/http/fake-backend-interceptor.spec.ts',
    covers: 'The fakeBackendInterceptor: in-memory answers, simulated latency and outages, other URLs passed on, and recovery behind retries.',
  },
  {
    path: 'src/app/core/http/logging-interceptor.spec.ts',
    covers: 'The loggingInterceptor: request, response, failure and cancellation entries, the Authorization note and SKIP_ACTIVITY_LOG.',
  },
  {
    path: 'src/app/core/http/retry-interceptor.spec.ts',
    covers: 'The retryInterceptor: GETs retried after 503s and network errors, with growing delays and a MAX_RETRIES budget; never POSTs or 4xx.',
  },
  {
    path: 'src/app/core/http/unauthorized-interceptor.spec.ts',
    covers: 'The unauthorizedInterceptor: a 401 for the current session signs the user out and still reaches the caller; other errors keep the session.',
  },
  {
    path: 'src/app/shared/ui/code-block.spec.ts',
    covers: 'The CodeBlock component: caption, dedented code and the copy button’s failure message.',
  },
  {
    path: 'src/app/shared/ui/demo-section.spec.ts',
    covers: 'The DemoSection component: a section named by its h2, and an optional id that anchor scrolling can focus.',
  },
  {
    path: 'src/app/shared/ui/rich-text.spec.ts',
    covers: 'The RichText component: backtick pairs become code elements, with no stray spaces and no markup ever interpreted.',
  },
  {
    path: 'src/app/shared/utils/dedent.spec.ts',
    covers: 'The dedent() helper used for every code sample (a plain function, no TestBed).',
  },
  {
    path: 'src/app/features/home/architecture/architecture-map.spec.ts',
    covers: 'The architecture map: one toggle button per topic, the detail panel that follows the pressed one, and no dead links.',
  },
  {
    path: 'src/app/features/home/bootstrapping/boot-file-viewer.spec.ts',
    covers: 'The boot file viewer: toggle buttons in browser and server groups that show one boot file at a time.',
  },
  {
    path: 'src/app/features/home/bootstrapping/render-modes.spec.ts',
    covers: 'The render-mode helpers: URL matching like @angular/ssr, the route-to-mode table and a drift guard on server routes (no TestBed).',
  },
  {
    path: 'src/app/features/home/home.snippets.spec.ts',
    covers: 'A drift guard: the copies of app.routes.ts and app.routes.server.ts shown on the overview match the real files (no TestBed).',
  },
  {
    path: 'src/app/features/home/home.spec.ts',
    covers: 'The overview page: heading outline, table of contents and focus, unique ids, valid ARIA references and the render-mode table.',
  },
  {
    path: 'src/app/features/home/injection/injection.spec.ts',
    covers: 'The injector demos: lookupPath() stopping at the first provider, the tree’s status text, and root versus per-instance services.',
  },
  {
    path: 'src/app/features/home/reactivity/reactive-graph-demo.spec.ts',
    covers: 'The reactive graph demo: total from price × quantity, when the effect runs, which nodes light up and the explanation text.',
  },
  {
    path: 'src/app/features/home/reactivity/rerender-explorer.spec.ts',
    covers: 'The re-render explorer: a toggle per situation with both verdicts in its name, the comparison panel and suggested fixes.',
  },
  {
    path: 'src/app/features/home/reactivity/timer-probe.spec.ts',
    covers: 'The timer probe: without zone.js, a timer that sets a plain field leaves the view stale; a signal or markForCheck() re-renders.',
  },
  {
    path: 'src/app/features/home/tour/lab-tour.spec.ts',
    covers: 'The lab tour renders one card link per lab, with its label and description, in navigation order.',
  },
  {
    path: 'src/app/features/signals/cart-store.spec.ts',
    covers: 'The CartStore signals: computed totals, immutable updates, capped quantities and the linkedSignal shipping choice.',
  },
  {
    path: 'src/app/features/signals/equality-demo.spec.ts',
    covers: 'The equality demo: a custom equal function ignores a new object with the same numbers; the default check does not.',
  },
  {
    path: 'src/app/features/signals/memo-demo.spec.ts',
    covers: 'The memo demo: computed() is lazy, computes once for many reads and recomputes only when a dependency has changed.',
  },
  {
    path: 'src/app/features/signals/product-card.spec.ts',
    covers: 'The ProductCard component: its inputs, including booleanAttribute and an alias, and the addToCart output.',
  },
  {
    path: 'src/app/features/signals/quantity-stepper.spec.ts',
    covers: 'The QuantityStepper: model() in both directions through a host component, clamped at min and max with aria-disabled.',
  },
  {
    path: 'src/app/features/signals/signals-lab.spec.ts',
    covers: 'The Signals page through the DOM: catalog filters, effects and onCleanup, focus after a removal and the linkedSignal reset.',
  },
  {
    path: 'src/app/features/signals/untracked-demo.spec.ts',
    covers: 'The untracked() demo: changing the untracked signal does not re-run the computed, which still reads its latest value later.',
  },
  {
    path: 'src/app/features/control-flow/control-flow-lab.spec.ts',
    covers: 'The Control flow page: heading outline, unique ids, every @defer block starting in its placeholder, and the @defer log.',
  },
  {
    path: 'src/app/features/control-flow/defer/defer-demos.spec.ts',
    covers: 'The five @defer demos (viewport, interaction, hover, timer, when): every state, focus after loading, and a re-armed timer.',
  },
  {
    path: 'src/app/features/control-flow/for-track/track-compare.spec.ts',
    covers: 'The @for track demo, where components and their state follow each item by id but not by $index, and its pure list helpers.',
  },
  {
    path: 'src/app/features/control-flow/if-else/bundle-budget.spec.ts',
    covers: 'The bundle budget’s @if / @else if / @else chain: only the matching branch exists, and an “as” alias of 0 falls to @else.',
  },
  {
    path: 'src/app/features/control-flow/let/let-demos.spec.ts',
    covers: 'The @let demos: order totals re-evaluated on each change, quantity validation, and an async count of 0 with @let versus “as”.',
  },
  {
    path: 'src/app/features/control-flow/switch/build-board.spec.ts',
    covers: 'The @switch demos: status badges with grouped @case and @default, and a view mode switching between cards, table and list.',
  },
  {
    path: 'src/app/features/forms/forms-lab.spec.ts',
    covers: 'The Forms page: one h1 and no skipped heading levels, a label for every control, and no HTTP request while rendering.',
  },
  {
    path: 'src/app/features/forms/reactive-forms/reactive-signup-form.spec.ts',
    covers: 'The Reactive Forms signup: FormArray rows, field and summary errors, the async username check, submit, reset and a 409 conflict.',
  },
  {
    path: 'src/app/features/forms/reactive-forms/reactive-validators.spec.ts',
    covers: 'The reactive validators: username format, the cross-field password match, error messages and the debounced async username check.',
  },
  {
    path: 'src/app/features/forms/signal-forms/registration-schema.spec.ts',
    covers: 'The Signal Forms registration schema: messages, cross-field, conditional and per-item rules, the HTTP username check and submit().',
  },
  {
    path: 'src/app/features/forms/signal-forms/signal-registration-form.spec.ts',
    covers: 'The Signal Forms registration form through the DOM: errors after touch, the username check, submit, outages, reset and focus.',
  },
  {
    path: 'src/app/features/routing/guards/auth-guard.spec.ts',
    covers: 'The authGuard and adminOnlyMatch guards: signed-out users are redirected to login with a returnUrl; only admins match.',
  },
  {
    path: 'src/app/features/routing/guards/unsaved-changes-guard.spec.ts',
    covers: 'The unsavedChangesGuard: leaving at once with nothing unsaved, otherwise waiting for the user’s “Stay” or “Leave anyway”.',
  },
  {
    path: 'src/app/features/routing/http-lab/interceptor-panel.spec.ts',
    covers: 'The interceptor panel: server settings bound both ways, session buttons, and test requests through the real interceptor chain.',
  },
  {
    path: 'src/app/features/routing/pages/feature-detail.spec.ts',
    covers: 'The feature detail page retries loading its previous/next links after a failure and keeps focus in the pagination.',
  },
  {
    path: 'src/app/features/routing/pages/feature-filters.spec.ts',
    covers: 'The feature catalogue’s query-param transforms: search text, category and sort turned into valid values (no TestBed).',
  },
  {
    path: 'src/app/features/routing/pages/return-url.spec.ts',
    covers: 'The safeReturnUrl() check: paths inside the routing lab pass; other origins and paths that escape the lab fail (no TestBed).',
  },
  {
    path: 'src/app/features/routing/resolvers/feature-resolver.spec.ts',
    covers: 'The feature resolvers: the loaded feature, a RedirectCommand back to the list on a 404 or any other error, and the page title.',
  },
  {
    path: 'src/app/features/routing/router-event-log.spec.ts',
    covers: 'The router event log’s wording for each navigation phase, cancellation, error and skipped navigation (no TestBed).',
  },
  {
    path: 'src/app/features/routing/routing.routes.spec.ts',
    covers: 'The routing lab’s real routes end to end: query params as inputs, resolvers, guards, login, the admin area and the leave prompt.',
  },
  {
    path: 'src/app/features/rxjs/bridge/bridge.spec.ts',
    covers: 'The toSignal() and toObservable() rules: requireSync, initialValue, errors and batched emissions, plus both bridge demos.',
  },
  {
    path: 'src/app/features/rxjs/events/pointer-tracker.spec.ts',
    covers: 'The pointer tracker: throttled pointer moves, arrow keys announced to screen readers, and its listeners removed on destroy.',
  },
  {
    path: 'src/app/features/rxjs/flattening/flattening-lane.spec.ts',
    covers: 'The four flattening operators given the same three requests: switchMap, mergeMap, concatMap and exhaustMap (no TestBed).',
  },
  {
    path: 'src/app/features/rxjs/resources/feature-card.spec.ts',
    covers: 'The httpResource() card through every status: idle, loading, resolved, error, reloading and local, plus cancellation.',
  },
  {
    path: 'src/app/features/rxjs/rxjs-lab.spec.ts',
    covers: 'The RxJS page against the real interceptor chain: page structure, both searches, the flattening playground and resources.',
  },
  {
    path: 'src/app/features/rxjs/search/glossary-search.spec.ts',
    covers: 'The GlossarySearch stream: debounced, deduplicated searches, stale requests cancelled by switchMap, and recovery after errors.',
  },
  {
    path: 'src/app/features/di/di-lab.spec.ts',
    covers: 'The DI & styling page: linked sections, the Shadow DOM card, encapsulation attributes, class and style bindings, and theming.',
  },
  {
    path: 'src/app/features/di/hierarchy/hierarchy.spec.ts',
    covers: 'Hierarchical injection: a shared root counter, one scoped counter per panel and its children, and a child environment injector.',
  },
  {
    path: 'src/app/features/di/hierarchy/resolution-modifiers.spec.ts',
    covers: 'The optional, self, skipSelf and host resolution modifiers, and the viewProviders that projected content cannot see.',
  },
  {
    path: 'src/app/features/di/injection/injection-context-lab.spec.ts',
    covers: 'The injection context demo: NG0203 from inject() in a click handler, the runInInjectionContext() fix, injectCounter() and error codes.',
  },
  {
    path: 'src/app/features/di/styling/toggle-chip.spec.ts',
    covers: 'The ToggleChip directive: host bindings for role, class and aria-pressed, keyboard toggling and its two-way pressed model.',
  },
  {
    path: 'src/app/features/di/tokens/tokens.spec.ts',
    covers: 'Injection tokens and factories: FEATURE_FLAGS and its overrides, KeyValueStore per platform, and the TEXT_PLUGINS multi provider.',
  },
  {
    path: 'src/app/features/reference/cheat-sheet-filter.spec.ts',
    covers: 'The cheat sheet’s pure filter functions and checks on its data (no TestBed).',
  },
  {
    path: 'src/app/features/reference/cheat-sheet.spec.ts',
    covers: 'The cheat sheet through the DOM: search, area toggles, the live count and “Clear filters”.',
  },
  {
    path: 'src/app/features/reference/then-vs-now.spec.ts',
    covers: 'The Then → Now page renders its heading structure, the table and every comparison.',
  },
  {
    path: 'src/app/features/reference/testing-guide.spec.ts',
    covers: 'This page renders every pattern and lists every spec file.',
  },
  {
    path: 'src/app/features/reference/examples/progress-tracker.spec.ts',
    covers: 'A root service with TestBed.inject() and an overridden InjectionToken.',
  },
  {
    path: 'src/app/features/reference/examples/status-badge.spec.ts',
    covers: 'Component inputs with setInput(), checked through the DOM.',
  },
  {
    path: 'src/app/features/reference/examples/feedback-buttons.spec.ts',
    covers: 'An output(), observed with subscribe() and a vi.fn() spy.',
  },
  {
    path: 'src/app/features/reference/examples/stepper.spec.ts',
    covers: 'A model() input, through a host component and through twoWayBinding().',
  },
  {
    path: 'src/app/features/reference/examples/feature-client.spec.ts',
    covers: 'HttpClient calls with provideHttpClientTesting() and HttpTestingController.',
  },
  {
    path: 'src/app/features/reference/examples/feature-card.spec.ts',
    covers: 'A component that loads data with httpResource(): loading, success and error states.',
  },
  {
    path: 'src/app/features/reference/examples/signed-in-guard.spec.ts',
    covers: 'A functional guard run with TestBed.runInInjectionContext().',
  },
  {
    path: 'src/app/features/reference/examples/lesson-detail.spec.ts',
    covers: 'A routed component with RouterTestingHarness and withComponentInputBinding().',
  },
  {
    path: 'src/app/features/reference/examples/deferred-panel.spec.ts',
    covers: 'A @defer block rendered state by state with DeferBlockBehavior.Manual.',
  },
  {
    path: 'src/app/features/reference/examples/signup-form.spec.ts',
    covers: 'Signal Forms schema validation, run in TestBed’s injection context.',
  },
  {
    path: 'src/app/features/reference/examples/term-search.spec.ts',
    covers: 'An RxJS debounceTime search with Vitest fake timers, and with vi.waitFor().',
  },
];

/** Zone-era testing tools and what replaces them without zone.js. */
export interface ZonelessTool {
  readonly zoneEra: string;
  readonly zoneless: string;
  readonly useFor: string;
}

export const ZONELESS_TOOLS: readonly ZonelessTool[] = [
  {
    zoneEra: 'fixture.detectChanges() after every change',
    zoneless: 'await fixture.whenStable()',
    useFor: 'After setInput(), a click or a signal change: Angular has already scheduled the render, so wait for it.',
  },
  {
    zoneEra: 'async(() => { fixture.whenStable().then(…) })',
    zoneless: 'async () => { await fixture.whenStable(); … }',
    useFor: 'Any test that waits: a plain async function, no wrapper.',
  },
  {
    zoneEra: 'fakeAsync(() => { …; tick(300); })',
    zoneless: 'vi.useFakeTimers();  vi.advanceTimersByTime(300);',
    useFor: 'Timers, debounceTime, delay. Call vi.useRealTimers() after each test.',
  },
  {
    zoneEra: 'fixture.detectChanges() inside fakeAsync',
    zoneless: 'TestBed.tick()',
    useFor: 'Render synchronously, e.g. with fake timers on, or before answering a pending HTTP request.',
  },
  {
    zoneEra: 'whenStable() waiting for every timer zone.js saw',
    zoneless: 'await vi.waitFor(() => expect(…))',
    useFor: 'Work Angular does not track, such as RxJS timers or third-party promises: retry until it passes.',
  },
];

/** One entry of the pattern catalogue: a real spec, explained. */
export interface TestingPattern {
  /** Becomes the element id, so the pattern can be linked to (#pattern-guard). */
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** The APIs the spec demonstrates. */
  readonly apis: readonly string[];
  /** The file under test and its spec, relative to the project root. */
  readonly subjectPath: string;
  readonly specPath: string;
  /** Verbatim excerpt of the spec (see testing-guide.snippets.ts). */
  readonly code: string;
  /** For patterns that replace an older Angular technique: the previous test, for comparison. */
  readonly before?: { readonly code: string; readonly caption: string };
}

const EXAMPLES = 'src/app/features/reference/examples/';

export const TESTING_PATTERNS: readonly TestingPattern[] = [
  {
    id: 'service',
    title: 'A service: TestBed.inject()',
    summary:
      'Ask TestBed for the service instead of calling new, so its inject() calls work. ' +
      'The providers array swaps a dependency for this spec file only.',
    apis: ['TestBed.inject()', 'TestBed.configureTestingModule()', 'InjectionToken'],
    subjectPath: `${EXAMPLES}progress-tracker.ts`,
    specPath: `${EXAMPLES}progress-tracker.spec.ts`,
    code: snippets.serviceSpec,
  },
  {
    id: 'inputs',
    title: 'Component inputs and the DOM: setInput() and whenStable()',
    summary:
      'Set inputs through the component ref, exactly as a parent template would, then await ' +
      'whenStable() and check the DOM. No detectChanges(): setting an input already schedules a render.',
    apis: ['TestBed.createComponent()', 'componentRef.setInput()', 'fixture.whenStable()'],
    subjectPath: `${EXAMPLES}status-badge.ts`,
    specPath: `${EXAMPLES}status-badge.spec.ts`,
    code: snippets.inputsSpec,
    before: { code: snippets.inputsThen, caption: 'status-badge.component.spec.ts' },
  },
  {
    id: 'outputs',
    title: 'Outputs: subscribe() with a spy',
    summary:
      'An output() returns an OutputRef: subscribe to it with a vi.fn() spy, click through the DOM, ' +
      'and assert on the calls.',
    apis: ['OutputRef.subscribe()', 'vi.fn()'],
    subjectPath: `${EXAMPLES}feedback-buttons.ts`,
    specPath: `${EXAMPLES}feedback-buttons.spec.ts`,
    code: snippets.outputSpec,
  },
  {
    id: 'model',
    title: 'Two-way binding: model() through a host component',
    summary:
      'A tiny host component binds [(value)] to a signal, so the test checks both directions the way ' +
      'a real parent uses them. twoWayBinding() does the same without a host.',
    apis: ['model()', 'twoWayBinding()', 'createComponent(…, { bindings })'],
    subjectPath: `${EXAMPLES}stepper.ts`,
    specPath: `${EXAMPLES}stepper.spec.ts`,
    code: snippets.modelSpec,
  },
  {
    id: 'http-client',
    title: 'HttpClient: provideHttpClientTesting() and HttpTestingController',
    summary:
      'The testing backend records requests instead of sending them. expectOne() finds a request, ' +
      'flush() answers it (with data or an error status), and verify() fails the test if a request ' +
      'was left unanswered.',
    apis: ['provideHttpClient()', 'provideHttpClientTesting()', 'HttpTestingController'],
    subjectPath: `${EXAMPLES}feature-client.ts`,
    specPath: `${EXAMPLES}feature-client.spec.ts`,
    code: snippets.httpClientSpec,
  },
  {
    id: 'http-resource',
    title: 'httpResource(): TestBed.tick(), then flush()',
    summary:
      'An httpResource() goes through the same testing backend. TestBed.tick() renders and sends the ' +
      'request; after flush(), whenStable() waits for the response to be rendered.',
    apis: ['httpResource()', 'TestBed.tick()', 'HttpTestingController'],
    subjectPath: `${EXAMPLES}feature-card.ts`,
    specPath: `${EXAMPLES}feature-card.spec.ts`,
    code: snippets.httpResourceSpec,
  },
  {
    id: 'guard',
    title: 'A functional guard: TestBed.runInInjectionContext()',
    summary:
      'A guard is a function that calls inject(), so run it inside TestBed’s injector and assert on ' +
      'what it returns: true, or a UrlTree redirect. No class, no providers entry, no Router spy.',
    apis: ['TestBed.runInInjectionContext()', 'CanActivateFn', 'UrlTree'],
    subjectPath: `${EXAMPLES}signed-in-guard.ts`,
    specPath: `${EXAMPLES}signed-in-guard.spec.ts`,
    code: snippets.guardSpec,
    before: { code: snippets.guardThen, caption: 'auth.guard.spec.ts' },
  },
  {
    id: 'router',
    title: 'A routed component: RouterTestingHarness',
    summary:
      'The harness navigates a real router (configured with provideRouter) and returns the routed ' +
      'component. With withComponentInputBinding(), path and query parameters arrive as inputs.',
    apis: ['RouterTestingHarness', 'provideRouter()', 'withComponentInputBinding()'],
    subjectPath: `${EXAMPLES}lesson-detail.ts`,
    specPath: `${EXAMPLES}lesson-detail.spec.ts`,
    code: snippets.routerSpec,
  },
  {
    id: 'defer',
    title: '@defer blocks: DeferBlockBehavior.Manual',
    summary:
      'In Manual mode, triggers never fire by themselves: getDeferBlocks() returns each block and ' +
      'render() shows the state you ask for. jsdom has no IntersectionObserver, so never rely on ' +
      '“on viewport” firing in a test.',
    apis: ['DeferBlockBehavior.Manual', 'fixture.getDeferBlocks()', 'DeferBlockState'],
    subjectPath: `${EXAMPLES}deferred-panel.ts`,
    specPath: `${EXAMPLES}deferred-panel.spec.ts`,
    code: snippets.deferSpec,
  },
  {
    id: 'signal-forms',
    title: 'Signal Forms validation: form() in an injection context',
    summary:
      'form() takes its injector from the current injection context. TestBed.runInInjectionContext() ' +
      'provides one, so the schema can be tested without rendering anything: set values, then read ' +
      'errors() and valid().',
    apis: ['form()', 'TestBed.runInInjectionContext()', 'FieldState.errors()'],
    subjectPath: `${EXAMPLES}signup-form.ts`,
    specPath: `${EXAMPLES}signup-form.spec.ts`,
    code: snippets.signalFormsSpec,
  },
  {
    id: 'timers',
    title: 'Time: fake timers for debounceTime, vi.waitFor() for the rest',
    summary:
      'Vitest fake timers replace fakeAsync() and tick(). They also freeze the timers Angular uses ' +
      'to schedule rendering, so render with TestBed.tick() rather than awaiting whenStable(). ' +
      'With real timers, vi.waitFor() retries an assertion until work Angular cannot see has finished.',
    apis: ['vi.useFakeTimers()', 'vi.advanceTimersByTime()', 'TestBed.tick()', 'vi.waitFor()'],
    subjectPath: `${EXAMPLES}term-search.ts`,
    specPath: `${EXAMPLES}term-search.spec.ts`,
    code: snippets.timersSpec,
    before: { code: snippets.timersThen, caption: 'term-search.component.spec.ts' },
  },
];
