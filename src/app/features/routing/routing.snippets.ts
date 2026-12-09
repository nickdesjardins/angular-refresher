/**
 * Code samples for the Routing & HTTP lab, rendered by <app-code-block> / <app-then-now>.
 * "Then" samples are older Angular code (NgModules, class guards, RxJS 5 patch operators);
 * "Now" samples mirror the real code in this feature folder and in core/http.
 * Template literals: backticks and dollar-brace sequences inside samples are escaped.
 */

// ---------------------------------------------------------------------------------------------
// Routes and lazy loading
// ---------------------------------------------------------------------------------------------

export const ROUTES_THEN = `
  // app.module.ts
  @NgModule({
    declarations: [AppComponent],
    imports: [
      BrowserModule,
      RouterModule.forRoot([
        { path: '', redirectTo: '/routing', pathMatch: 'full' },
        // A magic string: path to the module file + '#' + NgModule class name.
        // Typos only failed at runtime.
        { path: 'routing', loadChildren: './routing/routing.module#RoutingModule' },
      ]),
    ],
    bootstrap: [AppComponent],
  })
  export class AppModule {}

  // routing/routing.module.ts
  @NgModule({
    declarations: [RoutingLabComponent, FeatureListComponent, FeatureDetailComponent],
    imports: [
      CommonModule,
      RouterModule.forChild([
        {
          path: '',
          component: RoutingLabComponent,
          children: [
            { path: 'features', component: FeatureListComponent },
            {
              path: 'features/:id',
              component: FeatureDetailComponent,
              resolve: { feature: FeatureResolver },
            },
          ],
        },
      ]),
    ],
    providers: [FeatureResolver, AuthGuard],
  })
  export class RoutingModule {}
`;

export const ROUTES_NOW = `
  // app.config.ts
  provideRouter(routes, withComponentInputBinding(), withViewTransitions(/* ... */));

  // app.routes.ts
  {
    path: 'routing',
    title: 'Routing, Guards, Resolvers & Interceptors',
    loadChildren: () =>
      import('./features/routing/routing.routes').then((m) => m.ROUTING_LAB_ROUTES),
  },

  // features/routing/routing.routes.ts: a plain array, no NgModule
  export const ROUTING_LAB_ROUTES: Routes = [
    {
      path: '',
      loadComponent: () => import('./routing-lab').then((m) => m.RoutingLab),
      providers: [DraftStore],
      children: [
        { path: '', pathMatch: 'full', redirectTo: 'features' },
        {
          path: 'features',
          title: 'Feature catalogue · Routing lab',
          loadComponent: () => import('./pages/feature-list').then((m) => m.FeatureList),
        },
        {
          path: 'features/:id',
          title: featureTitleResolver,
          resolve: { feature: featureResolver },
          loadComponent: () => import('./pages/feature-detail').then((m) => m.FeatureDetail),
        },
        // admin (x2), login, editor ...
      ],
    },
  ];
`;

// ---------------------------------------------------------------------------------------------
// Route params and query params
// ---------------------------------------------------------------------------------------------

export const PARAMS_THEN = `
  // feature-detail.component.ts
  export class FeatureDetailComponent implements OnInit, OnDestroy {
    id: string;
    feature: Feature;
    private subscription: Subscription;

    constructor(private route: ActivatedRoute) {}

    ngOnInit() {
      // Observables, because the router reuses this component when only :id changes.
      this.subscription = this.route.paramMap
        .subscribe((params) => (this.id = params.get('id')));
      this.subscription.add(
        this.route.data.subscribe((data) => (this.feature = data['feature'])),
      );
    }

    ngOnDestroy() {
      this.subscription.unsubscribe();
    }
  }

  // feature-list.component.ts: query params the same way, then load by hand
  this.route.queryParamMap.subscribe((params) => {
    this.q = params.get('q') || '';
    this.loadFeatures(); // ...and drop responses that arrive out of order
  });
`;

export const PARAMS_NOW = `
  // app.config.ts: provideRouter(routes, withComponentInputBinding())

  // pages/feature-detail.ts
  export class FeatureDetail {
    /** From the :id path param. */
    readonly id = input.required<string>();
    /** From resolve: { feature: featureResolver }. */
    readonly feature = input.required<AngularFeature>();
  }

  // pages/feature-list.ts: query params, with transforms for missing or invalid values
  readonly q = input<string, string | undefined>('', { transform: toSearchText });
  readonly sort = input<FeatureSort, string | undefined>('name', { transform: toFeatureSort });

  // Re-fetches (and cancels the stale request) whenever the inputs change.
  protected readonly features = httpResource<readonly AngularFeature[]>(
    () => ({ url: '/api/features', params: { sort: this.sort() /* , q, category */ } }),
    { defaultValue: [] },
  );

  // Controls only write to the URL; the inputs, and so the request, follow.
  this.router.navigate([], {
    relativeTo: this.route,
    queryParams: { q: q || null },  // null removes the param
    queryParamsHandling: 'merge',
    replaceUrl: true,               // no history entry per keystroke
    scroll: 'manual',               // stay put: withInMemoryScrolling would scroll to the top
  });
`;

// ---------------------------------------------------------------------------------------------
// Guards
// ---------------------------------------------------------------------------------------------

export const GUARD_THEN = `
  // auth.guard.ts
  @Injectable()
  export class AuthGuard implements CanActivate {
    constructor(private auth: AuthService, private router: Router) {}

    canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
      if (this.auth.isLoggedIn) {
        return true;
      }
      // A guard could only answer true/false, so a redirect was a side effect + false.
      this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
      return false;
    }
  }

  // The class also had to be listed in an NgModule's providers: [AuthGuard]
  { path: 'admin', component: AdminComponent, canActivate: [AuthGuard] }
`;

export const GUARD_NOW = `
  // guards/auth-guard.ts
  export const authGuard: CanActivateFn = (_route, state) => {
    const auth = inject(AuthStore);
    const router = inject(Router);

    if (auth.user()) {
      return true;
    }
    // Returning a UrlTree IS the redirect.
    return router.createUrlTree(['/routing/login'], { queryParams: { returnUrl: state.url } });
  };

  // guards/admin-only-match.ts: false = "this config does not match, try the next one"
  export const adminOnlyMatch: CanMatchFn = () => inject(AuthStore).isAdmin();

  // routing.routes.ts: the same path twice
  { path: 'admin', canMatch: [adminOnlyMatch], data: { variant: 'admin' }, loadComponent: /* ... */ },
  { path: 'admin', canActivate: [authGuard], data: { variant: 'signed-in' }, loadComponent: /* ... */ },
`;

// ---------------------------------------------------------------------------------------------
// Resolvers
// ---------------------------------------------------------------------------------------------

export const RESOLVER_THEN = `
  // feature.resolver.ts (HttpClient replaced Http; RxJS 5 patched operators onto Observable)
  import 'rxjs/add/operator/catch';
  import 'rxjs/add/observable/of';

  @Injectable()
  export class FeatureResolver implements Resolve<Feature> {
    constructor(private http: HttpClient, private router: Router) {}

    resolve(route: ActivatedRouteSnapshot): Observable<Feature> {
      return this.http.get<Feature>('/api/features/' + route.paramMap.get('id'))
        .catch(() => {
          // Redirect as a side effect, and hand the component null in the meantime.
          this.router.navigate(['/features']);
          return Observable.of(null);
        });
    }
  }
`;

export const RESOLVER_NOW = `
  // resolvers/feature-resolver.ts
  export const featureResolver: ResolveFn<AngularFeature> = (route) => {
    const http = inject(HttpClient);
    const router = inject(Router);
    const id = route.paramMap.get('id') ?? '';

    return http.get<AngularFeature>(\`/api/features/\${encodeURIComponent(id)}\`).pipe(
      catchError((error: unknown) => {
        const queryParams = httpStatusOf(error) === 404 ? { missing: id } : { failed: id };
        // An explicit "redirect instead" value (a UrlTree would just become the data).
        return of(new RedirectCommand(router.createUrlTree(['/routing/features'], { queryParams })));
      }),
    );
  };
`;

// ---------------------------------------------------------------------------------------------
// Unsaved changes (canDeactivate)
// ---------------------------------------------------------------------------------------------

export const DEACTIVATE_THEN = `
  // can-deactivate.guard.ts
  export interface CanComponentDeactivate {
    canDeactivate(): boolean | Observable<boolean> | Promise<boolean>;
  }

  @Injectable()
  export class UnsavedChangesGuard implements CanDeactivate<CanComponentDeactivate> {
    canDeactivate(component: CanComponentDeactivate) {
      return component.canDeactivate ? component.canDeactivate() : true;
    }
  }

  // draft-editor.component.ts
  canDeactivate(): boolean {
    // A blocking, unstyled browser dialog.
    return !this.dirty || window.confirm('Discard your changes?');
  }
`;

export const DEACTIVATE_NOW = `
  // guards/unsaved-changes-guard.ts
  export const unsavedChangesGuard: CanDeactivateFn<LeaveConfirmation> = (
    component, _currentRoute, _currentState, nextState,
  ) =>
    component.hasUnsavedChanges() ? component.confirmLeave(nextState.url) : true;

  // pages/draft-editor.ts: the router waits for this Promise
  confirmLeave(targetUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this.prompt.set({ targetUrl, resolve }); // renders the inline "Leave without saving?" box
      afterNextRender(() => this.stayButton()?.nativeElement.focus(), { injector: this.injector });
    });
  }

  protected answer(leave: boolean): void {
    if (leave) {
      this.discard(); // a later guard's redirect runs canDeactivate again: don't ask twice
    }
    this.prompt()?.resolve(leave);  // true: navigation continues; false: it is cancelled
    this.prompt.set(null);
  }
`;

// ---------------------------------------------------------------------------------------------
// Route-scoped providers
// ---------------------------------------------------------------------------------------------

export const ROUTE_PROVIDERS_THEN = `
  // A lazy-loaded NgModule got its own child injector,
  // so its providers were scoped to that part of the app.
  @Injectable()
  export class DraftService {
    saved = { title: '', body: '' };
  }

  @NgModule({
    declarations: [DraftEditorComponent],
    imports: [CommonModule, FormsModule, RouterModule.forChild(routes)],
    providers: [DraftService],
  })
  export class RoutingModule {}
`;

export const ROUTE_PROVIDERS_NOW = `
  // draft-store.ts: not auto-provided, so it must be listed somewhere
  @Service({ autoProvided: false })
  export class DraftStore {
    private readonly _saved = signal<Draft>(INITIAL_DRAFT);
    readonly saved = this._saved.asReadonly();

    save(draft: Draft): void {
      this._saved.set(draft);
    }
  }

  // routing.routes.ts: an EnvironmentInjector for this route and its children
  { path: '', loadComponent: /* RoutingLab */, providers: [DraftStore], children: [/* ... */] }

  // pages/draft-editor.ts
  protected readonly store = inject(DraftStore);
`;

// ---------------------------------------------------------------------------------------------
// HTTP interceptors
// ---------------------------------------------------------------------------------------------

export const INTERCEPTOR_THEN = `
  // auth.interceptor.ts (the class-based HttpInterceptor)
  @Injectable()
  export class AuthInterceptor implements HttpInterceptor {
    constructor(private auth: AuthService) {}

    intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
      const token = this.auth.token;
      return next.handle(
        token ? req.clone({ setHeaders: { Authorization: 'Bearer ' + token } }) : req,
      );
    }
  }

  // app.module.ts: one multi-provider per class; their order is the chain's order
  @NgModule({
    imports: [BrowserModule, HttpClientModule],
    providers: [
      { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true },
      { provide: HTTP_INTERCEPTORS, useClass: LoggingInterceptor, multi: true },
      { provide: HTTP_INTERCEPTORS, useClass: RetryInterceptor, multi: true },
    ],
  })
  export class AppModule {}
`;

export const INTERCEPTOR_NOW = `
  // core/http/auth-token-interceptor.ts
  export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
    const token = inject(AuthStore).token();

    // parseAppApiUrl() (core/http/app-api-url.ts) accepts only relative /api/ URLs,
    // so the token is never sent to another origin.
    if (!token || !parseAppApiUrl(req.url)) {
      return next(req);
    }
    return next(req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }));
  };

  // app.config.ts: one list, in order
  provideHttpClient(
    withInterceptors([
      authTokenInterceptor,
      loggingInterceptor,
      unauthorizedInterceptor,
      retryInterceptor,
      fakeBackendInterceptor,
    ]),
  ),
`;

export const HTTP_CONTEXT_SAMPLE = `
  // core/http/http-context.ts: each token declares its default value
  export const MAX_RETRIES = new HttpContextToken<number>(() => 1);
  export const SKIP_ACTIVITY_LOG = new HttpContextToken<boolean>(() => false);

  // Caller (http-lab/test-requests.ts): metadata for the interceptors, never sent to the server
  this.http.get('/api/features', { context: new HttpContext().set(MAX_RETRIES, 0) });

  // core/http/retry-interceptor.ts (simplified)
  const maxRetries = req.context.get(MAX_RETRIES); // 1 unless the caller set it
  if (req.method !== 'GET' || maxRetries <= 0) {
    return next(req);
  }
  return next(req).pipe(
    retry({
      count: maxRetries,
      // Retry only "transient" failures (status 0 or 5xx), waiting a little longer each time.
      delay: (error: unknown, attempt: number) =>
        isTransient(error) ? timer(300 * attempt) : throwError(() => error),
    }),
  );
`;
