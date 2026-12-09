/**
 * Code samples for the Then → Now page. The "then" samples are older Angular code and exist only
 * as text. The "now" samples mirror real files of this app where one exists (main.ts,
 * app.config.ts, examples/feature-card.ts, examples/signed-in-guard.ts).
 */

export const bootstrapThen = `
  // polyfills.ts
  import 'zone.js/dist/zone'; // Included with Angular CLI.

  // main.ts
  import { enableProdMode } from '@angular/core';
  import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
  import { AppModule } from './app/app.module';
  import { environment } from './environments/environment';

  if (environment.production) {
    enableProdMode();
  }

  platformBrowserDynamic().bootstrapModule(AppModule);

  // app.module.ts
  @NgModule({
    declarations: [AppComponent, FeatureListComponent, FeatureCardComponent],
    imports: [BrowserModule, FormsModule, HttpModule, RouterModule.forRoot(routes)],
    providers: [FeatureService],
    bootstrap: [AppComponent],
  })
  export class AppModule {}
`;

export const bootstrapNow = `
  // main.ts
  import { bootstrapApplication } from '@angular/platform-browser';
  import { appConfig } from './app/app.config';
  import { App } from './app/app';

  bootstrapApplication(App, appConfig).catch((err: unknown) => console.error(err));

  // app.config.ts (shortened)
  export const appConfig: ApplicationConfig = {
    providers: [
      provideBrowserGlobalErrorListeners(),
      provideZonelessChangeDetection(),
      provideRouter(routes, withComponentInputBinding()),
      provideHttpClient(withInterceptors([authTokenInterceptor, loggingInterceptor])),
      provideClientHydration(withEventReplay()),
    ],
  };
`;

export const componentThen = `
  @Component({
    selector: 'app-feature-card',
    templateUrl: './feature-card.component.html',
  })
  export class FeatureCardComponent implements OnChanges {
    @Input() feature: AngularFeature;
    @Input() compact = false;
    @Output() selected = new EventEmitter<AngularFeature>();

    label: string;

    // Recompute derived fields by hand whenever an input changes.
    ngOnChanges(changes: SimpleChanges) {
      if (changes['feature']) {
        this.label = this.feature.name + ' (v' + this.feature.introduced + ')';
      }
    }

    select() {
      this.selected.emit(this.feature);
    }
  }
`;

export const componentNow = `
  @Component({
    selector: 'app-feature-card',
    templateUrl: './feature-card.html',
  })
  export class FeatureCard {
    readonly feature = input.required<AngularFeature>();
    readonly compact = input(false);
    readonly selected = output<AngularFeature>();

    // Derived state: recomputed only after feature() changes, and only when read.
    protected readonly label = computed(
      () => \`\${this.feature().name} (v\${this.feature().introduced})\`,
    );

    protected select(): void {
      this.selected.emit(this.feature());
    }
  }
`;

export const controlFlowThen = `
  <p *ngIf="loading; else list">Loading…</p>

  <ng-template #list>
    <ul *ngIf="features.length > 0; else empty">
      <li *ngFor="let feature of features; trackBy: trackById">
        {{ feature.name }}
      </li>
    </ul>
  </ng-template>

  <ng-template #empty>
    <p>No features match.</p>
  </ng-template>
`;

export const controlFlowNow = `
  @if (loading()) {
    <p>Loading…</p>
  } @else {
    <ul>
      @for (feature of features(); track feature.id) {
        <li>{{ feature.name }}</li>
      } @empty {
        <li>No features match.</li>
      }
    </ul>
  }
`;

export const diThen = `
  export const API_URL = new InjectionToken<string>('API_URL');

  @Injectable()
  export class FeatureService {
    constructor(private http: Http, @Inject(API_URL) private apiUrl: string) {}

    getFeatures(): Observable<AngularFeature[]> {
      return this.http.get(this.apiUrl + '/features').map((res) => res.json());
    }
  }

  // app.module.ts: every service had to be registered in an NgModule.
  @NgModule({
    providers: [FeatureService, { provide: API_URL, useValue: '/api' }],
  })
  export class AppModule {}
`;

export const diNow = `
  // A token with a factory is provided in the root injector automatically.
  export const API_URL = new InjectionToken<string>('API_URL', { factory: () => '/api' });

  // @Service(): an app-wide singleton, created the first time something injects it.
  @Service()
  export class FeatureService {
    private readonly http = inject(HttpClient);
    private readonly apiUrl = inject(API_URL);

    getFeatures(): Observable<AngularFeature[]> {
      return this.http.get<AngularFeature[]>(\`\${this.apiUrl}/features\`);
    }
  }

  // Nothing to register in app.config.ts.
`;

export const routingThen = `
  const routes: Routes = [
    { path: '', component: HomeComponent },
    { path: 'features/:id', component: FeatureDetailComponent, canActivate: [AuthGuard] },
    { path: 'admin', loadChildren: './admin/admin.module#AdminModule', canLoad: [AuthGuard] },
  ];

  @Injectable()
  export class AuthGuard implements CanActivate, CanLoad {
    constructor(private auth: AuthService, private router: Router) {}

    canActivate(): boolean {
      if (this.auth.isLoggedIn()) {
        return true;
      }
      this.router.navigate(['/login']);
      return false;
    }

    canLoad(): boolean {
      return this.canActivate();
    }
  }

  // FeatureDetailComponent
  ngOnInit() {
    this.subscription = this.route.paramMap.subscribe((params) => this.load(params.get('id')));
  }
`;

export const routingNow = `
  export const routes: Routes = [
    { path: '', loadComponent: () => import('./home').then((m) => m.Home) },
    {
      path: 'features/:id',
      canActivate: [signedInGuard],
      loadComponent: () => import('./feature-detail').then((m) => m.FeatureDetail),
    },
    {
      path: 'admin',
      canMatch: [() => inject(AuthStore).isAdmin()],
      loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
    },
  ];

  export const signedInGuard: CanActivateFn = (_route, state) => {
    if (inject(AuthStore).isLoggedIn()) {
      return true;
    }
    return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  };

  // FeatureDetail: withComponentInputBinding() turns the :id parameter into an input.
  readonly id = input.required<string>();
`;

export const dataLoadingThen = `
  import 'rxjs/add/operator/map';

  export class FeatureCardComponent implements OnChanges, OnDestroy {
    @Input() featureId: string;
    feature: AngularFeature;
    loading = false;
    error = false;
    private subscription: Subscription;

    constructor(private http: Http) {}

    ngOnChanges() {
      if (this.subscription) {
        this.subscription.unsubscribe(); // drop the previous request
      }
      this.loading = true;
      this.error = false;
      this.subscription = this.http
        .get('/api/features/' + encodeURIComponent(this.featureId))
        .map((res) => res.json())
        .subscribe(
          (feature) => {
            this.feature = feature;
            this.loading = false;
          },
          () => {
            this.error = true;
            this.loading = false;
          },
        );
    }

    ngOnDestroy() {
      if (this.subscription) {
        this.subscription.unsubscribe();
      }
    }
  }
`;

export const dataLoadingNow = `
  @Component({
    selector: 'app-feature-card',
    template: \`
      @if (feature.hasValue()) {
        <h3 class="font-semibold">{{ feature.value().name }}</h3>
        <p>{{ feature.value().summary }}</p>
      } @else if (feature.error()) {
        <p role="alert">Could not load “{{ featureId() }}”.</p>
      } @else {
        <p>Loading…</p>
      }
    \`,
  })
  export class FeatureCard {
    readonly featureId = input.required<string>();

    protected readonly feature = httpResource<AngularFeature>(
      () => \`/api/features/\${encodeURIComponent(this.featureId())}\`,
    );
  }
`;

export const migrationCommands = `
  # 1. Update one major version per run, for example from 21 to 22 (ng update refuses bigger jumps).
  ng update @angular/core@22 @angular/cli@22

  # 2. Modernise the code. Run one migration, review the diff, run the tests, commit.
  ng generate @angular/core:standalone --mode=convert-to-standalone
  ng generate @angular/core:standalone --mode=prune-ng-modules
  ng generate @angular/core:standalone --mode=standalone-bootstrap
  ng generate @angular/core:control-flow        # *ngIf, *ngFor, [ngSwitch] → @if, @for, @switch
  ng generate @angular/core:inject              # constructor parameters → inject()
  ng generate @angular/core:signals             # @Input, @Output, @ViewChild… → input(), output(), viewChild()
  ng generate @angular/core:route-lazy-loading  # component: X → loadComponent: () => import(…)
  ng generate @angular/core:ngclass-to-class    # [ngClass] → [class.x] bindings where possible
  ng generate @angular/core:ngstyle-to-style    # [ngStyle] → [style.x] bindings where possible
  ng generate @angular/core:service             # @Injectable → @Service() where applicable
  ng generate @angular/core:self-closing-tag    # <app-x></app-x> → <app-x />
`;
