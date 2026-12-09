/**
 * Code samples for the Dependency Injection & Styling lab, rendered by <app-code-block> and
 * <app-then-now>. They are plain strings, never live code: the "then" samples deliberately use
 * older Angular patterns (NgModules, constructor injection, @HostBinding, ngClass, /deep/) that are
 * used nowhere else in this app. "Now" samples mirror the real files in this feature folder.
 *
 * Backticks and `${` inside the samples are escaped so they stay part of the string.
 */
export const diSnippets = {
  injectThen: `
    // counter.service.ts
    @Injectable()
    export class CounterService {
      count = 0;

      constructor(private logger: LoggerService) {}

      increment() {
        this.count++;
        this.logger.log('count is now ' + this.count);
      }
    }

    // app.module.ts: services had to be listed in a providers array, usually an NgModule's
    @NgModule({
      declarations: [AppComponent, CounterPanelComponent],
      imports: [BrowserModule],
      providers: [CounterService, LoggerService],
      bootstrap: [AppComponent],
    })
    export class AppModule {}

    // counter-panel.component.ts: dependencies arrive as constructor parameters
    export class CounterPanelComponent {
      constructor(private counter: CounterService) {}
    }
  `,

  injectNow: `
    // counters.ts: no NgModule, no constructor parameters
    @Service()
    export class RootCounter {
      readonly id = inject(InstanceTracker).next('RootCounter');
      private readonly log = inject(ActivityLog);
      private readonly _count = signal(0);
      readonly count = this._count.asReadonly();

      increment(source: string): void {
        this._count.update((value) => value + 1);
        this.log.add('di', \`\${source}: RootCounter #\${this.id} is now \${this._count()} everywhere\`);
      }
    }

    // counter-panel.ts
    export class CounterPanel {
      protected readonly root = inject(RootCounter);
    }
  `,

  injectionContexts: `
    // 1. Field initializers and constructors of classes that Angular creates
    export class CounterPanel {
      protected readonly root = inject(RootCounter); // field initializer

      constructor() {
        inject(DestroyRef).onDestroy(() => console.log('panel destroyed')); // constructor
      }
    }

    // 2. Factories and provider functions that Angular calls for you
    export const FEATURE_FLAGS = new InjectionToken<FeatureFlags>('FEATURE_FLAGS', {
      factory: () => ({ newCheckout: false, betaBadges: false, source: 'the root factory' }),
    });
    provideAppInitializer(() => inject(ConfigStore).load());
    export const authGuard: CanActivateFn = () => inject(AuthStore).isLoggedIn();

    // 3. Any function called synchronously from 1 or 2: an "inject helper"
    export function injectCounter(): Counter {
      assertInInjectionContext(injectCounter); // a clear error that names this helper
      return inject(ScopedCounter, { optional: true }) ?? inject(RootCounter);
    }

    // NOT an injection context: event handlers, setTimeout callbacks, code after an await
    protected onClick(): void {
      inject(RootCounter); // throws NG0203
    }

    // The fix: capture an Injector while you can, then re-enter its context later
    private readonly injector = inject(Injector);
    protected onLaterClick(): void {
      const counter = runInInjectionContext(this.injector, injectCounter);
    }
  `,

  serviceThen: `
    // providedIn (Angular 6+) made services tree-shakable root singletons
    @Injectable({ providedIn: 'root' })
    export class RootCounter {
      constructor(private log: ActivityLog) {}
    }

    // Component-scoped: a plain @Injectable() that exists only where it is listed
    @Injectable()
    export class ScopedCounter {}

    @Component({
      selector: 'app-counter-panel',
      providers: [ScopedCounter],
      template: '...',
    })
    export class CounterPanelComponent {}
  `,

  serviceNow: `
    @Service() // = @Injectable({ providedIn: 'root' }), with inject() only
    export class RootCounter {
      private readonly log = inject(ActivityLog);
    }

    @Service({ autoProvided: false }) // registered nowhere until a providers array lists it
    export class ScopedCounter {}

    @Component({
      selector: 'app-counter-panel',
      providers: [ScopedCounter], // a new instance for every <app-counter-panel>
      template: '...',
    })
    export class CounterPanel {
      protected readonly root = inject(RootCounter); // not provided here: the root instance
      protected readonly scoped = inject(ScopedCounter); // found on this element: one per panel
    }

    // Keep @Injectable for constructor injection, useClass/useValue/useExisting/useFactory
    // on the decorator, or non-root scopes such as providedIn: 'platform'.
    @Injectable({ providedIn: 'platform' })
    export class PlatformWideCache {}
  `,

  viewProviders: `
    @Component({
      selector: 'app-providers-host',
      imports: [VisibilityProbe],
      providers: [{ provide: FROM_PROVIDERS, useValue: 'visible' }],
      viewProviders: [{ provide: FROM_VIEW_PROVIDERS, useValue: 'visible' }],
      template: \`
        <app-visibility-probe label="View child" />  <!-- sees both tokens -->
        <ng-content />                               <!-- projected: FROM_PROVIDERS only -->
      \`,
    })
    export class ProvidersHost {}

    // The PARENT's template decides what gets projected:
    // <app-providers-host>
    //   <app-visibility-probe label="Content child" />
    // </app-providers-host>

    export class VisibilityProbe {
      protected readonly fromProviders = inject(FROM_PROVIDERS, { optional: true });
      protected readonly fromViewProviders = inject(FROM_VIEW_PROVIDERS, { optional: true });
    }
  `,

  modifiersThen: `
    // Resolution modifiers were parameter decorators on the constructor
    export class ProbeComponent {
      constructor(
        @Optional() private missing: MissingService,
        @Self() @Optional() private own: PanelConfig,
        @SkipSelf() private fromParent: PanelConfig,
        @Host() private withinHost: PanelConfig,
        @Inject(API_URL) private apiUrl: string,
      ) {}
    }
  `,

  modifiersNow: `
    export class ModifierProbe {
      // null instead of an NG0201 error when nothing provides it
      private readonly missing = inject(NEVER_PROVIDED, { optional: true });
      // only this element's own providers
      private readonly own = inject(PROVIDED_BY, { self: true, optional: true });
      // start the search at the parent, skipping this element
      private readonly fromParent = inject(PROVIDED_BY, { skipSelf: true });
      // stop at the host component of the template this element is declared in
      private readonly withinHost = inject(PROVIDED_BY, { host: true });
      // no @Inject(): the token itself is the argument
      private readonly apiUrl = inject(API_URL);
    }
  `,

  tokenThen: `
    // tokens.ts: InjectionToken replaced the older OpaqueToken
    export const FEATURE_FLAGS = new InjectionToken<FeatureFlags>('FEATURE_FLAGS');

    // app.module.ts: the default value had to be registered in an NgModule
    @NgModule({
      providers: [{ provide: FEATURE_FLAGS, useValue: { newCheckout: false, betaBadges: false } }],
    })
    export class AppModule {}

    // beta-area.component.ts: override for one subtree
    @Component({
      selector: 'app-beta-area',
      providers: [{ provide: FEATURE_FLAGS, useValue: { newCheckout: true, betaBadges: true } }],
      template: '<app-flag-readout></app-flag-readout>',
    })
    export class BetaAreaComponent {}

    // flag-readout.component.ts: a token parameter needed @Inject()
    export class FlagReadoutComponent {
      constructor(@Inject(FEATURE_FLAGS) public flags: FeatureFlags) {}
    }
  `,

  tokenNow: `
    // feature-flags.ts: the token carries its own default value
    export const FEATURE_FLAGS = new InjectionToken<FeatureFlags>('FEATURE_FLAGS', {
      providedIn: 'root', // the default when there is a factory
      factory: () => ({ newCheckout: false, betaBadges: false, source: 'the root factory' }),
    });

    // feature-flags-demo.ts: BetaArea overrides it for its own subtree only
    @Component({
      selector: 'app-beta-area',
      imports: [FlagReadout],
      providers: [{ provide: FEATURE_FLAGS, useValue: BETA_FLAGS }],
      template: '<app-flag-readout label="Inside BetaArea" />',
    })
    export class BetaArea {}

    // feature-flags-demo.ts: FlagReadout reads whichever value is closest
    export class FlagReadout {
      protected readonly flags = inject(FEATURE_FLAGS);
    }

    // tokens.spec.ts: tests override it the same way
    TestBed.configureTestingModule({
      providers: [{ provide: FEATURE_FLAGS, useValue: { ...BETA_FLAGS, source: 'test' } }],
    });
  `,

  factoryThen: `
    // AOT compilation needed an exported, named function (no arrow functions in metadata)
    export function keyValueStoreFactory(platformId: Object) {
      return isPlatformBrowser(platformId) ? new SessionStorageStore() : new MemoryStore();
    }

    @NgModule({
      providers: [
        { provide: KeyValueStore, useFactory: keyValueStoreFactory, deps: [PLATFORM_ID] },
      ],
    })
    export class AppModule {}
  `,

  factoryNow: `
    @Service({
      // Runs in an injection context the first time anything injects KeyValueStore
      factory: () =>
        isPlatformBrowser(inject(PLATFORM_ID)) ? new SessionStorageStore() : new KeyValueStore(),
    })
    export class KeyValueStore {
      readonly implementation: string = 'KeyValueStore (in memory)';
      private readonly values = new Map<string, string>();

      read(key: string): string | null {
        return this.values.get(key) ?? null;
      }

      write(key: string, value: string): void {
        this.values.set(key, value);
      }
    }

    export class SessionStorageStore extends KeyValueStore {
      // overrides read() and write() to use window.sessionStorage
    }

    // store-demo.ts: consumers never know which implementation they got
    private readonly store = inject(KeyValueStore);
  `,

  multiProviders: `
    // text-plugins.ts
    export const TEXT_PLUGINS = new InjectionToken<readonly TextPlugin[]>('TEXT_PLUGINS');

    export function provideTextPlugin(plugin: TextPlugin): Provider {
      return { provide: TEXT_PLUGINS, useValue: plugin, multi: true };
    }

    // slug-pipeline.ts
    @Component({
      selector: 'app-slug-pipeline',
      providers: [
        provideTextPlugin(trimPlugin),
        provideTextPlugin(stripAccentsPlugin),
        provideTextPlugin(lowercasePlugin),
        provideTextPlugin(hyphenatePlugin),
      ],
      template: '...',
    })
    export class SlugPipeline {
      // One array with every value registered for the token, in registration order
      protected readonly plugins = inject(TEXT_PLUGINS);
    }
  `,

  routeProviders: `
    // app.routes.ts: a route with providers gets its own EnvironmentInjector. The router creates
    // it the first time the route matches; the route's components, guards, resolvers and child
    // routes all resolve from it.
    export const routes: Routes = [
      {
        path: 'admin',
        providers: [
          AdminStore, // @Service({ autoProvided: false })
          provideEnvironmentInitializer(() => inject(AdminStore).warmUp()),
        ],
        loadChildren: () => import('./admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
    ];

    // app.config.ts, opt-in: without this feature, route injectors live as long as the app.
    // This app leaves it out, which is why the Routing lab's saved draft survives a trip to
    // another lab.
    provideRouter(routes, withAutoCleanupInjectors());
  `,

  initializerThen: `
    // The factory returned the function to run; a returned Promise delayed the bootstrap
    export function loadConfigFactory(config: ConfigService) {
      return () => config.load();
    }

    @NgModule({
      providers: [
        ConfigService,
        { provide: APP_INITIALIZER, useFactory: loadConfigFactory, deps: [ConfigService], multi: true },
      ],
    })
    export class AppModule {}
  `,

  initializerNow: `
    // app.config.ts: runs once during bootstrap, in an injection context.
    // Return a Promise or an Observable to make the app wait for it.
    export const appConfig: ApplicationConfig = {
      providers: [provideAppInitializer(() => inject(ConfigStore).load())],
    };

    // Runs when the environment injector it is provided in is created:
    // the root one, a route's, or one you create yourself (environment-injector-demo.ts)
    const injector = createEnvironmentInjector(
      [
        FeatureSession,
        provideEnvironmentInitializer(() => inject(ActivityLog).add('di', 'Initializer ran')),
      ],
      this.parent, // inject(EnvironmentInjector), captured in a field initializer
      'Feature injector #1',
    );
    injector.get(FeatureSession);
    injector.destroy(); // runs DestroyRef callbacks of everything it created
  `,

  emulatedCss: `
    /* What you write in ScopeCardA's styles */
    :host { display: block; }
    .card { border-left: 0.5rem solid #6d28d9; }

    /* What the browser receives. The id is a hash of the component definition, so it changes
       only when the component changes, and the server and the browser agree on it. */
    [_nghost-ng-c1234567890] { display: block; }
    .card[_ngcontent-ng-c1234567890] { border-left: 0.5rem solid #6d28d9; }

    /* ScopeCardB's .card rule gets ITS OWN attribute, so the two rules never meet */
    .card[_ngcontent-ng-c0987654321] { border: 2px dashed #0f766e; }
  `,

  noneEncapsulation: `
    @Component({
      selector: 'app-none-demo',
      encapsulation: ViewEncapsulation.None,
      template: \`<p class="di-none-demo__badge">...</p>\`,
      styles: \`
        /* Not rewritten: global for as long as any NoneDemo exists */
        .di-none-demo__badge { border: 2px solid #a16207; }
      \`,
    })
    export class NoneDemo {}
  `,

  shadowEncapsulation: `
    @Component({
      selector: 'app-shadow-scope-card',
      encapsulation: ViewEncapsulation.ShadowDom,
      template: '<div class="frame">...</div>',
      styles: \`
        :host { display: block; }
        /* The frame sits on an inner element: page rules that match the host element itself
           (such as Tailwind's * reset) beat :host rules for normal declarations. */
        .frame { border: 2px solid var(--shadow-accent, #334155); }
        .title { color: var(--shadow-accent, #334155); }
      \`,
    })
    export class ShadowScopeCard {}

    // shadow-demo.ts template: custom properties set on the host inherit into the shadow root
    // <app-shadow-scope-card [style.--shadow-accent]="accent()" />
  `,

  ngDeepThen: `
    // parent.component.ts: the parent pierced into the child's template.
    // Older versions accepted /deep/ and >>>; later versions spell it ::ng-deep.
    @Component({
      selector: 'app-parent',
      template: '<app-theme-preview class="active"></app-theme-preview>',
      styles: [\`
        :host /deep/ app-theme-preview .title { color: rebeccapurple; }
        :host /deep/ app-theme-preview.active { box-shadow: 0 0 0 6px plum; }
      \`],
    })
    export class ParentComponent {}
    // Breaks as soon as the child renames .title, and it reaches into EVERY component below
    // this host, not only into app-theme-preview's own template.
  `,

  ngDeepNow: `
    // theme-preview.ts: the child exposes knobs instead of being pierced
    @Component({
      selector: 'app-theme-preview',
      template: '...',
      styles: \`
        :host { border: 2px solid var(--accent, #334155); }
        :host(.active) { box-shadow: 0 0 0 0.375rem var(--accent-ring, #cbd5e1); }
        .title { color: var(--accent, #334155); }
      \`,
    })
    export class ThemePreview {}

    // theming-demo.ts template: the parent only touches the child's host element
    // <app-theme-preview [class.active]="active()" [style.--accent]="selected().accent" />
  `,

  classStyleThen: `
    <!-- NgClass and NgStyle came from CommonModule -->
    <div class="track"
         [ngClass]="{ 'is-highlighted': highlighted, 'rounded-full': pill, 'shadow-lg': raised }">
      <div class="bar" [ngStyle]="{ 'width.%': width, 'background-color': stripe }"></div>
    </div>
    <p [ngClass]="width === 100 ? 'font-semibold text-emerald-800' : 'text-slate-700'">
      {{ caption }}
    </p>
  `,

  classStyleNow: `
    <!-- Built-in bindings: nothing to import, and they merge with the static class -->
    <div class="track"
         [class.is-highlighted]="highlighted()"
         [class]="shapeClasses()"
         [style.--stripe-color]="stripe()">
      <div class="bar" [style.width.%]="width()"></div>
    </div>
    <p [class]="captionClass()">{{ caption() }}</p>
  `,

  hostThen: `
    @Directive({ selector: '[appToggleChip]' })
    export class ToggleChipDirective {
      @Input() pressed = false;
      @Output() pressedChange = new EventEmitter<boolean>();

      @HostBinding('attr.role') role = 'button';
      @HostBinding('attr.tabindex') tabindex = 0;
      @HostBinding('class.is-active') get isActive() { return this.pressed; }
      @HostBinding('attr.aria-pressed') get ariaPressed() { return this.pressed; }

      @HostListener('click')
      toggle() {
        this.pressed = !this.pressed;
        this.pressedChange.emit(this.pressed);
      }

      @HostListener('keydown.enter', ['$event'])
      @HostListener('keydown.space', ['$event'])
      onActivationKey(event: KeyboardEvent) {
        event.preventDefault();
        this.toggle();
      }
    }
  `,

  hostNow: `
    @Directive({
      selector: '[appToggleChip]',
      host: {
        role: 'button',
        tabindex: '0',
        class: 'toggle-chip',
        '[class.is-active]': 'pressed()',
        '[attr.aria-pressed]': 'pressed()',
        '(click)': 'toggle()',
        '(keydown.enter)': 'onActivationKey($event)',
        '(keydown.space)': 'onActivationKey($event)',
      },
    })
    export class ToggleChip {
      readonly pressed = model(false); // [(pressed)] two-way binding, replaces @Input + @Output

      toggle(): void {
        this.pressed.update((value) => !value);
      }

      protected onActivationKey(event: Event): void {
        event.preventDefault();
        if (event instanceof KeyboardEvent && event.repeat) {
          return;
        }
        this.toggle();
      }
    }

    // host-binding-demo.ts template
    // <span appToggleChip [(pressed)]="bold">Bold</span>
  `,
} as const;
