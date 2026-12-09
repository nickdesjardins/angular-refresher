/**
 * Data for the Then → Now cheat sheet: older Angular patterns and their Angular 22 replacements.
 *
 * The modern side of every row was checked against the Angular 22.3 type definitions in
 * node_modules or the v22 documentation, and its version numbers come from an API's own
 * `@publicApi <version>` / `@deprecated <version>` annotation or from the docs. "Stable since" means
 * the version in which the API left developer preview, not necessarily the one that introduced it.
 * The older Angular facts (HttpClient replacing Http, providedIn: 'root' in v6, pipeable
 * operators in RxJS 5.5) are release history, not something the v22 type definitions can confirm.
 *
 * The older Angular side is text only. Legacy APIs never appear as live code in this app.
 */

/** Areas of the framework, in the order the table groups them (also the area filter's values). */
export const CHEAT_SHEET_AREAS = [
  'App structure',
  'Components',
  'Templates',
  'Change detection',
  'Dependency injection',
  'Routing',
  'HTTP',
  'RxJS',
  'Forms',
  'Styling',
  'Animations',
  'Tooling & testing',
  'SSR',
] as const;

export type CheatSheetArea = (typeof CHEAT_SHEET_AREAS)[number];

/** Pages of this app that show a modern pattern live, with the link text used in the table. */
export const LAB_LINKS = {
  '/': 'Overview',
  '/signals': 'Signals lab',
  '/control-flow': 'Control flow lab',
  '/forms': 'Forms lab',
  '/routing': 'Routing & HTTP lab',
  '/rxjs': 'RxJS lab',
  '/di': 'DI & styling lab',
  '/testing': 'Testing guide',
} as const satisfies Record<string, string>;

export type LabPath = keyof typeof LAB_LINKS;

export interface CheatSheetRow {
  /** Stable id, used to track rows in @for. */
  readonly id: string;
  readonly area: CheatSheetArea;
  /** The older Angular way, as short code-like text. */
  readonly thenCode: string;
  /** The Angular 22 way. */
  readonly nowCode: string;
  /** One line: what changed and why it matters. */
  readonly note: string;
  /** A page of this app that demonstrates the modern pattern, when one exists. */
  readonly lab?: LabPath;
}

export const CHEAT_SHEET_ROWS: readonly CheatSheetRow[] = [
  // ── App structure ──────────────────────────────────────────────────────────────────────────
  {
    id: 'bootstrap',
    area: 'App structure',
    thenCode: 'platformBrowserDynamic().bootstrapModule(AppModule)',
    nowCode: 'bootstrapApplication(App, appConfig)',
    note: 'Bootstraps the root component directly. The CLI compiles ahead of time, so no JIT compiler is shipped.',
    lab: '/',
  },
  {
    id: 'root-module',
    area: 'App structure',
    thenCode: '@NgModule({ declarations, imports, providers, bootstrap: [AppComponent] })',
    nowCode: 'export const appConfig: ApplicationConfig = { providers: [...] };',
    note: 'No root NgModule: app-wide services and framework features are providers in app.config.ts.',
    lab: '/',
  },
  {
    id: 'declarations',
    area: 'App structure',
    thenCode: 'declarations: [HeroListComponent, HeroDetailComponent]',
    nowCode: '@Component({ imports: [HeroDetail, DatePipe], ... })',
    note: 'Components are standalone by default and import what their own template uses. No module scope to keep in sync.',
    lab: '/',
  },
  {
    id: 'module-imports',
    area: 'App structure',
    thenCode: 'imports: [BrowserModule, HttpModule, RouterModule.forRoot(routes)]',
    nowCode: 'providers: [provideRouter(routes), provideHttpClient(withInterceptors([...]))]',
    note: 'provideX() functions configure framework features; withY() options are tree-shaken when unused.',
    lab: '/',
  },
  {
    id: 'shared-module',
    area: 'App structure',
    thenCode: 'SharedModule re-exporting CommonModule, FormsModule and shared components',
    nowCode: 'imports: [AsyncPipe, RouterLink, CodeBlock] in each component',
    note: 'No barrel modules. @if and @for need no import, and the compiler warns about imports a template does not use.',
  },
  {
    id: 'entry-components',
    area: 'App structure',
    thenCode: 'entryComponents: [ConfirmDialogComponent]',
    nowCode: '(nothing to declare)',
    note: 'The Ivy compiler made entryComponents unnecessary and the option no longer exists. Any component can be created dynamically.',
  },
  {
    id: 'zone-polyfill',
    area: 'App structure',
    thenCode: "import 'zone.js/dist/zone';  // polyfills.ts",
    nowCode: 'provideZonelessChangeDetection()  // optional: zoneless is the default',
    note: 'Zoneless has been the default since v21. This app does not install zone.js at all.',
    lab: '/',
  },

  // ── Components ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'input',
    area: 'Components',
    thenCode: '@Input() name: string;',
    nowCode: 'name = input<string>();  /  name = input.required<string>();',
    note: 'Inputs are read-only signals: read name() in the template and derive from it with computed().',
    lab: '/signals',
  },
  {
    id: 'output',
    area: 'Components',
    thenCode: '@Output() saved = new EventEmitter<Hero>();',
    nowCode: 'saved = output<Hero>();',
    note: 'Same emit() call and (saved) binding. Outputs are not RxJS Subjects; outputFromObservable() turns an Observable into one.',
    lab: '/signals',
  },
  {
    id: 'two-way',
    area: 'Components',
    thenCode: '@Input() value: number;  @Output() valueChange = new EventEmitter<number>();',
    nowCode: 'value = model(0);',
    note: 'One writable signal that supports [(value)]. Writing it inside the child updates the parent.',
    lab: '/signals',
  },
  {
    id: 'on-changes',
    area: 'Components',
    thenCode: 'ngOnChanges(changes: SimpleChanges) { this.fullName = ...; }',
    nowCode: "fullName = computed(() => this.first() + ' ' + this.last());",
    note: 'Derive values from input signals with computed(); keep effect() for side effects such as logging or storage.',
    lab: '/signals',
  },
  {
    id: 'view-child',
    area: 'Components',
    thenCode: "@ViewChild('chart') chart: ElementRef;",
    nowCode: "chart = viewChild<ElementRef>('chart');  /  viewChild.required(...)",
    note: 'Query results are signals, so computed() and effects react when they change.',
  },
  {
    id: 'content-children',
    area: 'Components',
    thenCode: '@ContentChildren(TabComponent) tabs: QueryList<TabComponent>;',
    nowCode: 'tabs = contentChildren(Tab);',
    note: 'A Signal of a read-only array instead of a QueryList with a changes Observable.',
  },
  {
    id: 'on-destroy',
    area: 'Components',
    thenCode: 'ngOnDestroy() { this.subscription.unsubscribe(); }',
    nowCode: 'inject(DestroyRef).onDestroy(() => ...)',
    note: 'Register cleanup where the resource is created, even inside helper functions. Lifecycle hooks still exist.',
  },
  {
    id: 'after-view-init',
    area: 'Components',
    thenCode: 'ngAfterViewInit() { /* measure or focus the DOM */ }',
    nowCode: 'afterNextRender(() => { /* measure or focus the DOM */ });',
    note: 'Runs after the next render and only in the browser, so DOM code is safe during server rendering.',
  },
  {
    id: 'host-bindings',
    area: 'Components',
    thenCode: "@HostBinding('class.active') active;  @HostListener('click') toggle() {}",
    nowCode: "host: { '[class.active]': 'active()', '(click)': 'toggle()' }",
    note: 'Host bindings and listeners are declared in the component metadata, next to the template.',
  },
  {
    id: 'dynamic-components',
    area: 'Components',
    thenCode: 'vcr.createComponent(resolver.resolveComponentFactory(AlertComponent))',
    nowCode: "vcr.createComponent(Alert, { bindings: [inputBinding('type', type)] })",
    note: 'Pass the class itself. ComponentFactoryResolver no longer exists; inputBinding() and outputBinding() wire inputs and outputs.',
  },
  {
    id: 'content-projection',
    area: 'Components',
    thenCode: '<ng-content select=".title"></ng-content>',
    nowCode: '<ng-content select=".title">Fallback title</ng-content>',
    note: 'Projection works as before, and ng-content can now hold fallback content for when nothing is projected.',
  },
  {
    id: 'naming',
    area: 'Components',
    thenCode: 'hero-list.component.ts  →  class HeroListComponent',
    nowCode: 'hero-list.ts  →  class HeroList',
    note: 'The current style guide drops the type suffixes on files and classes. This app follows it.',
  },

  // ── Templates ──────────────────────────────────────────────────────────────────────────────
  {
    id: 'if',
    area: 'Templates',
    thenCode: '<div *ngIf="user; else loading">…</div>  <ng-template #loading>…</ng-template>',
    nowCode: '@if (user(); as u) { … } @else { … }',
    note: 'Built-in block syntax: no directive import, and no ng-template for the else branch.',
    lab: '/control-flow',
  },
  {
    id: 'for',
    area: 'Templates',
    thenCode: '<li *ngFor="let hero of heroes; trackBy: trackById">',
    nowCode: '@for (hero of heroes(); track hero.id) { … } @empty { … }',
    note: 'track is required, so rows are never re-created because of a forgotten trackBy. @empty covers the empty case.',
    lab: '/control-flow',
  },
  {
    id: 'switch',
    area: 'Templates',
    thenCode: '<div [ngSwitch]="status"> <p *ngSwitchCase="\'ok\'">…</p> …',
    nowCode: "@switch (status()) { @case ('ok') { … } @default { … } }",
    note: 'No host element or directive import is needed.',
    lab: '/control-flow',
  },
  {
    id: 'let',
    area: 'Templates',
    thenCode: '<div *ngIf="user$ | async as user">  (only to name a value)',
    nowCode: '@let user = user$ | async;',
    note: '@let declares a read-only template variable without adding an element or a condition.',
    lab: '/control-flow',
  },
  {
    id: 'defer',
    area: 'Templates',
    thenCode: 'Lazy loading only per route (one NgModule per lazy route)',
    nowCode: '@defer (on viewport) { <app-chart /> } @placeholder { … }',
    note: "The compiler moves the block's standalone dependencies into a separate chunk, loaded when the trigger fires.",
    lab: '/control-flow',
  },
  {
    id: 'ng-template',
    area: 'Templates',
    thenCode: '<ng-template #row> + ngTemplateOutlet (via CommonModule)',
    nowCode: '<ng-template #row> + ngTemplateOutlet (import NgTemplateOutlet)',
    note: 'Unchanged: ng-template is still how you pass reusable template fragments around.',
  },

  // ── Change detection ───────────────────────────────────────────────────────────────────────
  {
    id: 'zone',
    area: 'Change detection',
    thenCode: 'zone.js patches every async API, then the whole tree is checked',
    nowCode: 'Zoneless: signal writes, input changes, template and host listeners schedule rendering',
    note: 'Only views that read changed state refresh. A setTimeout or await on its own no longer triggers a check.',
    lab: '/signals',
  },
  {
    id: 'onpush',
    area: 'Change detection',
    thenCode: 'changeDetection: ChangeDetectionStrategy.OnPush  (opt-in)',
    nowCode: 'OnPush by default;  ChangeDetectionStrategy.Eager to opt out',
    note: 'The old always-check strategy is now called Eager (Default is a deprecated alias); ng update adds Eager to existing components.',
  },
  {
    id: 'mark-for-check',
    area: 'Change detection',
    thenCode: 'this.items = result;  this.cdr.markForCheck();  // or this.cdr.detectChanges()',
    nowCode: 'this.items.set(result);',
    note: 'Writing a signal schedules its readers for refresh. markForCheck() and detectChanges() still exist (AsyncPipe calls markForCheck()), but app code rarely needs either.',
    lab: '/signals',
  },
  {
    id: 'run-outside',
    area: 'Change detection',
    thenCode: "zone.runOutsideAngular(() => addEventListener('mousemove', ...))",
    nowCode: "addEventListener('mousemove', ...)  // no zone, no extra checks",
    note: 'Without zone.js, a listener added in code causes a render only if it changes a signal. Existing NgZone calls are harmless.',
  },
  {
    id: 'on-stable',
    area: 'Change detection',
    // Dot-chained first(): .pipe() only arrived with RxJS 5.5 (see the RxJS rows).
    thenCode: 'this.zone.onStable.first().subscribe(() => ...)',
    nowCode: 'afterNextRender(() => ...)  /  afterEveryRender(() => ...)',
    note: 'NgZone.onStable and onMicrotaskEmpty never emit in a zoneless app; render hooks replace them.',
  },

  // ── Dependency injection ───────────────────────────────────────────────────────────────────
  {
    id: 'inject',
    area: 'Dependency injection',
    thenCode: 'constructor(private http: Http, private logger: Logger) {}',
    nowCode: 'private readonly http = inject(HttpClient);',
    note: 'inject() works in field initializers, constructors, factories, guards and interceptors, and in helper functions called from those places.',
    lab: '/di',
  },
  {
    id: 'service',
    area: 'Dependency injection',
    thenCode: '@Injectable() class HeroService {}  + providers: [HeroService] in AppModule',
    nowCode: '@Service() export class HeroStore {}',
    note: "A tree-shakable root singleton, like @Injectable({ providedIn: 'root' }) (v6+, still supported), except that @Service() classes get their dependencies only through inject().",
    lab: '/di',
  },
  {
    id: 'scoped-service',
    area: 'Dependency injection',
    thenCode: '@Component({ providers: [EditorState] })',
    nowCode: '@Service({ autoProvided: false })  + @Component({ providers: [EditorState] })',
    note: 'Hierarchical injectors work as before; autoProvided: false keeps the service out of the root injector, so it exists only where a providers array lists it.',
    lab: '/di',
  },
  {
    id: 'injection-token',
    area: 'Dependency injection',
    thenCode: "{ provide: API_URL, useValue: '/api' } in a module  + @Inject(API_URL) url: string",
    nowCode: "new InjectionToken<string>('API_URL', { factory: () => '/api' })  + inject(API_URL)",
    note: 'A token with a factory is provided in root automatically; any providers array can still override it.',
    lab: '/di',
  },
  {
    id: 'inject-options',
    area: 'Dependency injection',
    thenCode: '@Optional() @SkipSelf() private parent: ParentMenu',
    nowCode: 'inject(ParentMenu, { optional: true, skipSelf: true })',
    note: 'The parameter decorators became options: optional, self, skipSelf and host.',
    lab: '/di',
  },
  {
    id: 'app-initializer',
    area: 'Dependency injection',
    thenCode: '{ provide: APP_INITIALIZER, useFactory: init, deps: [Config], multi: true }',
    nowCode: 'provideAppInitializer(() => inject(Config).load())',
    note: 'Runs in an injection context; return a Promise or Observable to hold startup until it finishes.',
  },
  {
    id: 'lazy-service',
    area: 'Dependency injection',
    thenCode: 'Services ship with their module (lazy only through a lazy-loaded NgModule)',
    nowCode: "heavy = injectAsync(() => import('./heavy').then((m) => m.Heavy));",
    note: "Downloads a service's code the first time it is needed, optionally prefetched with onIdle. Stable since v22.",
  },

  // ── Routing ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'router-module',
    area: 'Routing',
    thenCode: 'RouterModule.forRoot(routes)',
    nowCode: 'provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling(...))',
    note: 'Router options became withX() features that are tree-shaken when unused.',
    lab: '/routing',
  },
  {
    id: 'lazy-routes',
    area: 'Routing',
    thenCode: "loadChildren: './admin/admin.module#AdminModule'",
    nowCode: "loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES)",
    note: 'A real dynamic import() the bundler checks. It returns a Routes array, or use loadComponent for one component.',
    lab: '/routing',
  },
  {
    id: 'for-child',
    area: 'Routing',
    thenCode: 'RouterModule.forChild(routes) in AdminModule',
    nowCode: 'export const ADMIN_ROUTES: Routes = [...];',
    note: 'Feature routes are a plain array. A route can scope services to its subtree with its own providers.',
    lab: '/routing',
  },
  {
    id: 'class-guard',
    area: 'Routing',
    thenCode: 'class AuthGuard implements CanActivate { canActivate() { ... } }',
    nowCode: "authGuard: CanActivateFn = () => inject(Auth).isLoggedIn() || inject(Router).parseUrl('/login');",
    note: 'Guards are plain functions that call inject(). Passing guard classes as DI tokens in a route is deprecated.',
    lab: '/routing',
  },
  {
    id: 'guard-redirect',
    area: 'Routing',
    thenCode: "this.router.navigate(['/login']);  return false;",
    nowCode: "return router.createUrlTree(['/login']);  /  new RedirectCommand(...)",
    note: 'Returning a UrlTree or a RedirectCommand cancels the navigation and redirects in one step.',
    lab: '/routing',
  },
  {
    id: 'resolver',
    area: 'Routing',
    thenCode: 'class HeroResolver implements Resolve<Hero> { resolve(route) { ... } }',
    nowCode: 'heroResolver: ResolveFn<Hero> = (route) => inject(Heroes).load(...);',
    note: 'With withComponentInputBinding(), resolved data arrives in the input with the same name.',
    lab: '/routing',
  },
  {
    id: 'can-load',
    area: 'Routing',
    thenCode: 'canLoad: [AdminGuard]',
    nowCode: 'canMatch: [adminGuard]',
    note: 'CanLoad is deprecated. A canMatch guard that returns false lets another route match instead.',
    lab: '/routing',
  },
  {
    id: 'route-params',
    area: 'Routing',
    thenCode: "this.route.paramMap.subscribe((params) => this.id = params.get('id'));",
    nowCode: 'id = input.required<string>();  // + withComponentInputBinding()',
    note: 'Path params, query params, static data and resolved data are bound straight to inputs.',
    lab: '/routing',
  },
  {
    id: 'route-title',
    area: 'Routing',
    thenCode: "this.titleService.setTitle('Heroes');  // in every component",
    nowCode: "{ path: 'heroes', title: 'Heroes', loadComponent: ... }",
    note: 'Route titles (plus an optional TitleStrategy) give every page a document title. This app uses one.',
  },

  // ── HTTP ───────────────────────────────────────────────────────────────────────────────────
  {
    id: 'http-client',
    area: 'HTTP',
    thenCode: "import { HttpModule, Http } from '@angular/http';",
    nowCode: 'private readonly http = inject(HttpClient);',
    note: 'HttpClient replaced Http. It is provided in root automatically; provideHttpClient() only configures it.',
    lab: '/routing',
  },
  {
    id: 'res-json',
    area: 'HTTP',
    thenCode: 'this.http.get(url).map((res) => res.json())',
    nowCode: 'this.http.get<Hero[]>(url)',
    note: 'JSON is parsed for you, and the type parameter types the response body.',
    lab: '/routing',
  },
  {
    id: 'http-client-module',
    area: 'HTTP',
    thenCode: 'imports: [HttpClientModule]',
    nowCode: 'provideHttpClient(withInterceptors([...]))',
    note: 'HttpClientModule is deprecated (and uses XHR). provideHttpClient() uses the fetch backend by default.',
    lab: '/routing',
  },
  {
    id: 'interceptors',
    area: 'HTTP',
    thenCode: 'class AuthInterceptor implements HttpInterceptor  + { provide: HTTP_INTERCEPTORS, multi: true }',
    nowCode: 'authInterceptor: HttpInterceptorFn  + withInterceptors([authInterceptor])',
    note: 'Functional interceptors can call inject() and run in the order they are listed.',
    lab: '/routing',
  },
  {
    id: 'loading-flags',
    area: 'HTTP',
    thenCode: 'this.loading = true; this.http.get(url).subscribe((d) => { this.data = d; this.loading = false; });',
    nowCode: "data = httpResource<Hero[]>(() => '/api/heroes?q=' + this.q());",
    note: 'value(), status(), isLoading() and error() are signals, and it refetches when q() changes. Stable since v22.',
    lab: '/rxjs',
  },
  {
    id: 'http-context',
    area: 'HTTP',
    thenCode: 'Custom headers (or a subclass of Http) to pass flags to shared code',
    nowCode: 'context: new HttpContext().set(SKIP_ACTIVITY_LOG, true)',
    note: "Per-request options for interceptors that never reach the server. This app's logging interceptor reads one.",
    lab: '/routing',
  },

  // ── RxJS ───────────────────────────────────────────────────────────────────────────────────
  {
    id: 'pipeable',
    area: 'RxJS',
    thenCode: "import 'rxjs/add/operator/map';  source.map(f).filter(g)",
    nowCode: "import { filter, map } from 'rxjs';  source.pipe(map(f), filter(g))",
    note: 'Pipeable operators (RxJS 5.5+) are plain functions: tree-shakable and easy to compose.',
    lab: '/rxjs',
  },
  {
    id: 'creation',
    area: 'RxJS',
    thenCode: "import 'rxjs/add/observable/of';  Observable.of(1, 2)",
    nowCode: "import { of } from 'rxjs';  of(1, 2)",
    note: "Creation functions are imported straight from 'rxjs'.",
    lab: '/rxjs',
  },
  {
    id: 'renamed-operators',
    area: 'RxJS',
    thenCode: '.do()  .catch()  .finally()  .switch()',
    nowCode: 'tap()  catchError()  finalize()  switchAll()',
    note: 'Renamed when operators became standalone functions, because the old names are JavaScript keywords.',
    lab: '/rxjs',
  },
  {
    id: 'take-until',
    area: 'RxJS',
    thenCode: 'source.takeUntil(this.destroy$)  + destroy$.next() in ngOnDestroy',
    nowCode: 'source.pipe(takeUntilDestroyed())',
    note: 'Completes the stream when the component or service is destroyed. Outside an injection context, pass a DestroyRef.',
    lab: '/rxjs',
  },
  {
    id: 'to-signal',
    area: 'RxJS',
    thenCode: 'this.sub = obs$.subscribe((value) => this.value = value);  /  obs$ | async',
    nowCode: 'value = toSignal(obs$, { initialValue: [] });',
    note: 'Subscribes immediately and unsubscribes on destroy. Unlike the async pipe, the value can also feed computed(). The async pipe still works.',
    lab: '/rxjs',
  },
  {
    id: 'to-observable',
    area: 'RxJS',
    thenCode: 'query$ = new Subject<string>();  (input)="query$.next(...)"',
    nowCode: 'toObservable(this.query).pipe(debounceTime(300), ...)',
    note: 'Bridges a signal into RxJS when you need time-based operators such as debounceTime.',
    lab: '/rxjs',
  },
  {
    id: 'subject-store',
    area: 'RxJS',
    thenCode: 'private state = new BehaviorSubject<State>(initial);  state$ = this.state.asObservable();',
    nowCode: 'private readonly state = signal(initial);  readonly total = computed(...);',
    note: 'Signals for state. Keep RxJS for events over time: debouncing, cancellation, websockets.',
    lab: '/signals',
  },
  {
    id: 'switch-map-loading',
    area: 'RxJS',
    thenCode: 'this.id$.switchMap((id) => this.http.get(url + id))',
    nowCode: 'rxResource({ params: () => this.id(), stream: ({ params }) => api.get(params) })',
    note: 'resource() and rxResource() drop stale loads like switchMap and expose status signals. Stable since v22.',
    lab: '/rxjs',
  },

  // ── Forms ──────────────────────────────────────────────────────────────────────────────────
  {
    id: 'ng-model',
    area: 'Forms',
    thenCode: '<input name="email" [(ngModel)]="user.email" required>  (FormsModule)',
    nowCode: 'f = form(this.model, schema);  <input [formField]="f.email" />',
    note: 'Signal Forms (stable since v22): the model signal is the single source of truth.',
    lab: '/forms',
  },
  {
    id: 'typed-forms',
    area: 'Forms',
    thenCode: "new FormGroup({ email: new FormControl('') })  // value: any",
    nowCode: "new FormGroup({ email: new FormControl('', { nonNullable: true }) })",
    note: 'Reactive forms are strictly typed. nonNullable makes reset() restore the initial value instead of null.',
    lab: '/forms',
  },
  {
    id: 'validators',
    area: 'Forms',
    thenCode: "email: ['', [Validators.required, Validators.email]]",
    nowCode: "required(p.email);  email(p.email, { message: 'Enter a valid email.' });",
    note: 'Rules live in a schema function, separate from the template, and can carry their own messages.',
    lab: '/forms',
  },
  {
    id: 'async-validators',
    area: 'Forms',
    // Before the { asyncValidators } options object existed, the async validator was the third
    // array item.
    thenCode: "username: ['', Validators.required, (control) => this.http.get(...).map(...)]",
    nowCode: 'debounce(p.username, 300);  validateHttp(p.username, { ... });',
    note: 'Async rules are declarative, and pending() tells you a check is running.',
    lab: '/forms',
  },
  {
    id: 'field-state',
    area: 'Forms',
    thenCode: 'form.valid   control.errors   control.touched',
    nowCode: 'f().valid()   f.email().errors()   f.email().touched()',
    note: 'All field state is signals, so computed() values and templates stay in sync.',
    lab: '/forms',
  },
  {
    id: 'submit',
    area: 'Forms',
    thenCode: '(ngSubmit)="form.valid && save()"',
    nowCode: '<form [formRoot]="f">  /  submit(f, async (field) => ...)',
    note: 'The action is skipped while a validation rule fails, and server errors it returns are shown on the matching fields.',
    lab: '/forms',
  },

  // ── Styling ────────────────────────────────────────────────────────────────────────────────
  {
    id: 'ng-class',
    area: 'Styling',
    thenCode: '[ngClass]="{ active: isActive, disabled: isOff }"',
    nowCode: '[class.active]="isActive()"  /  [class]="{ active: isActive() }"',
    note: 'Native class bindings accept strings, arrays and objects, with no directive import.',
    lab: '/di',
  },
  {
    id: 'ng-style',
    area: 'Styling',
    thenCode: "[ngStyle]=\"{ 'width.px': width }\"",
    nowCode: '[style.width.px]="width()"  /  [style]="styles()"',
    note: 'Style bindings support units and style maps natively.',
    lab: '/di',
  },
  {
    id: 'ng-deep',
    area: 'Styling',
    thenCode: ':host /deep/ .child   (or >>>, ::ng-deep)',
    nowCode: ':host { --accent: teal; }  and the child reads var(--accent)',
    note: '::ng-deep is strongly discouraged and kept only for backwards compatibility. Custom properties cross encapsulation by design.',
    lab: '/di',
  },
  {
    id: 'shadow-dom',
    area: 'Styling',
    thenCode: 'encapsulation: ViewEncapsulation.Native',
    nowCode: 'encapsulation: ViewEncapsulation.ShadowDom',
    note: 'Native is gone; ShadowDom uses the standard Shadow DOM API. Emulated is still the default.',
    lab: '/di',
  },
  {
    id: 'host-styles',
    area: 'Styling',
    thenCode: ':host { display: block; }  in the component stylesheet',
    nowCode: "host: { class: 'block' }   (:host still works)",
    note: 'Static host classes can live in the metadata. :host and :host-context() are still supported.',
    lab: '/di',
  },

  // ── Animations ─────────────────────────────────────────────────────────────────────────────
  {
    id: 'animate-enter-leave',
    area: 'Animations',
    thenCode: "animations: [trigger('fade', [transition(':enter', [...])])]  + [@fade]",
    nowCode: '<div animate.enter="fade-in" animate.leave="fade-out">  + CSS keyframes',
    note: 'Native enter/leave animations apply CSS classes (stable since v20.2). The animations component option is deprecated since v20.2.',
  },
  {
    id: 'animations-module',
    area: 'Animations',
    thenCode: 'imports: [BrowserAnimationsModule]',
    nowCode: '(nothing to import for animate.enter and animate.leave)',
    note: 'BrowserAnimationsModule, provideAnimations() and provideAnimationsAsync() are deprecated since v20.2.',
  },
  {
    id: 'animation-callbacks',
    area: 'Animations',
    thenCode: '(@fade.done)="onDone($event)"',
    nowCode: '(animate.leave)="slideOut($event)"  then call $event.animationComplete()',
    note: 'The function form hands you the element, so any animation library or the Web Animations API can run it.',
  },
  {
    id: 'route-animations',
    area: 'Animations',
    thenCode: '[@routeAnimation]="outlet.activatedRouteData"',
    nowCode: 'provideRouter(routes, withViewTransitions())',
    note: "Uses the browser's View Transitions API. This app enables it, skips it for same-page navigations (onViewTransitionCreated in app.config.ts), and its global styles drop the animation for users who prefer reduced motion.",
  },

  // ── Tooling & testing ──────────────────────────────────────────────────────────────────────
  {
    id: 'build-system',
    area: 'Tooling & testing',
    thenCode: '.angular-cli.json + webpack  (ng eject to customise)',
    nowCode: 'angular.json + @angular/build:application  (esbuild, Vite dev server)',
    note: 'Much faster builds, with server rendering and prerendering in the same builder.',
  },
  {
    id: 'build-prod',
    area: 'Tooling & testing',
    thenCode: 'ng build --prod',
    nowCode: 'ng build',
    note: 'Production is the default configuration for ng build; ng serve uses development.',
  },
  {
    id: 'prod-mode',
    area: 'Tooling & testing',
    thenCode: 'if (environment.production) { enableProdMode(); }',
    nowCode: '(nothing: optimized builds switch production mode on)',
    note: 'The CLI sets production mode when optimization is on, so calling enableProdMode() is discouraged.',
  },
  {
    id: 'unit-tests',
    area: 'Tooling & testing',
    thenCode: 'Karma + Jasmine  (ng test opens Chrome)',
    nowCode: 'Vitest through @angular/build:unit-test  (jsdom in Node)',
    note: 'Vitest is the default for new projects; real browsers are optional through Vitest browser mode.',
    lab: '/testing',
  },
  {
    id: 'fake-async',
    area: 'Tooling & testing',
    thenCode: 'fakeAsync(() => { ...; tick(300); fixture.detectChanges(); })',
    nowCode: 'vi.useFakeTimers();  vi.advanceTimersByTime(300);  TestBed.tick();',
    note: 'fakeAsync and tick need zone.js. Zoneless tests use async/await, whenStable() and Vitest fake timers.',
    lab: '/testing',
  },
  {
    id: 'detect-changes',
    area: 'Tooling & testing',
    thenCode: "component.name = 'Ada';  fixture.detectChanges();",
    nowCode: "fixture.componentRef.setInput('name', 'Ada');  await fixture.whenStable();",
    note: 'Set inputs through the component ref and let Angular schedule rendering, as it does in the app.',
    lab: '/testing',
  },
  {
    id: 'testbed-get',
    area: 'Tooling & testing',
    thenCode: 'TestBed.get(HeroService)',
    nowCode: 'TestBed.inject(HeroService)',
    note: 'Typed result. Use TestBed.runInInjectionContext() for functions that call inject().',
    lab: '/testing',
  },
  {
    id: 'router-testing',
    area: 'Tooling & testing',
    thenCode: 'RouterTestingModule.withRoutes(routes)',
    nowCode: 'provideRouter(routes)  + RouterTestingHarness',
    note: 'RouterTestingModule is deprecated. The harness navigates and returns the routed component.',
    lab: '/testing',
  },
  {
    id: 'http-testing',
    area: 'Tooling & testing',
    thenCode: 'MockBackend (@angular/http/testing), then HttpClientTestingModule',
    nowCode: 'provideHttpClient(), provideHttpClientTesting()  + HttpTestingController',
    note: 'HttpClientTestingModule is deprecated in favour of the provider function.',
    lab: '/testing',
  },
  {
    id: 'e2e',
    area: 'Tooling & testing',
    thenCode: 'Protractor  (ng e2e)',
    nowCode: 'ng e2e offers Playwright, Cypress, Nightwatch, WebdriverIO or Puppeteer',
    note: 'The CLI no longer ships an end-to-end framework: pick one and the CLI adds it.',
  },
  {
    id: 'lint',
    area: 'Tooling & testing',
    thenCode: 'ng lint  with TSLint + codelyzer',
    nowCode: 'ESLint with angular-eslint',
    note: 'When a project has no lint target, ng lint offers to add angular-eslint.',
  },
  {
    id: 'updates',
    area: 'Tooling & testing',
    thenCode: 'Upgrade by hand: bump package.json, then fix what broke',
    nowCode: 'ng update @angular/core @angular/cli   + ng generate @angular/core:<migration>',
    note: 'ng update runs automatic migrations; optional schematics convert code to control flow, inject(), signal inputs and more.',
  },

  // ── SSR ────────────────────────────────────────────────────────────────────────────────────
  {
    id: 'universal',
    area: 'SSR',
    thenCode: 'Angular Universal: ServerModule + renderModuleFactory() in an Express engine',
    nowCode: '@angular/ssr: provideServerRendering(withRoutes(serverRoutes))',
    note: 'Server rendering is built into the CLI, and each route picks how it is rendered.',
    lab: '/',
  },
  {
    id: 'render-modes',
    area: 'SSR',
    thenCode: 'Every route rendered on the server per request',
    nowCode: 'RenderMode.Prerender  |  RenderMode.Server  |  RenderMode.Client  (per route)',
    note: 'Hybrid rendering: this app prerenders most pages and renders the routing and RxJS labs in the browser.',
    lab: '/',
  },
  {
    id: 'hydration',
    area: 'SSR',
    thenCode: 'BrowserModule.withServerTransition({ appId })  (client re-renders the page)',
    nowCode: 'provideClientHydration()',
    note: 'Hydration reuses the server-rendered DOM instead of destroying and recreating it.',
  },
  {
    id: 'event-replay',
    area: 'SSR',
    thenCode: 'Clicks made before the app boots are lost',
    nowCode: 'Event replay  (on by default with provideClientHydration(), via incremental hydration)',
    note: 'Events captured before hydration are replayed once the app is interactive. Incremental hydration (the default since v22) turns it on, so withEventReplay() is only needed after withNoIncrementalHydration(); this app still lists it.',
  },
  {
    id: 'incremental-hydration',
    area: 'SSR',
    thenCode: 'The whole page boots at once',
    nowCode: '@defer (hydrate on viewport) { … }',
    note: 'Incremental hydration is on by default with provideClientHydration() since v22.',
  },
  {
    id: 'transfer-cache',
    area: 'SSR',
    thenCode: 'The browser fetches again the data the server already loaded',
    nowCode: 'HttpClient transfer cache  (on by default with provideClientHydration())',
    note: 'Responses fetched during server rendering are reused by the browser instead of requested again.',
  },
  {
    id: 'platform-checks',
    area: 'SSR',
    thenCode: 'if (isPlatformBrowser(this.platformId)) { /* use window */ }',
    nowCode: 'afterNextRender(() => { /* use window */ });',
    note: 'Render hooks never run on the server, so browser-only code needs no platform check.',
  },
];
