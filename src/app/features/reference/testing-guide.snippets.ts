/**
 * Code samples for the testing guide.
 *
 * Every "now" sample is copied verbatim from a real, passing spec in ./examples (the source file is
 * named above each export; "// …" marks lines left out). When a spec changes, copy the change here.
 * The "then" samples are Karma + Jasmine code from older Angular versions and exist only as text.
 */

export const commands = `
  ng test                                          # watch mode in a terminal: re-runs on every save
  ng test --watch=false                            # run everything once, e.g. in CI
  ng test --include src/app/features/reference     # only the specs in a folder (or a glob)
  ng test --include src/app/shared/ui/code-block.ts  # a source file runs its own spec
  ng test --filter "StatusBadge"                   # only tests whose suite/test name matches a regex
  ng test --list-tests                             # print the spec files that would run, then exit
  ng test --coverage                               # coverage report (needs @vitest/coverage-v8 or -istanbul)
`;

export const setupThen = `
  // src/test.ts, loaded by karma.conf.js before any spec
  import 'zone.js/dist/long-stack-trace-zone';
  import 'zone.js/dist/proxy.js';
  import 'zone.js/dist/sync-test';
  import 'zone.js/dist/jasmine-patch';
  import 'zone.js/dist/async-test';
  import 'zone.js/dist/fake-async-test';
  import { getTestBed } from '@angular/core/testing';
  import {
    BrowserDynamicTestingModule,
    platformBrowserDynamicTesting
  } from '@angular/platform-browser-dynamic/testing';

  declare var __karma__: any;
  declare var require: any;

  // Prevent Karma from running prematurely.
  __karma__.loaded = function () {};

  // First, initialize the Angular testing environment.
  getTestBed().initTestEnvironment(
    BrowserDynamicTestingModule,
    platformBrowserDynamicTesting()
  );
  // Then we find all the tests.
  const context = require.context('./', true, /\\.spec\\.ts$/);
  // And load the modules.
  context.keys().map(context);
  // Finally, start Karma to run the tests.
  __karma__.start();
`;

export const setupNow = `
  // No test.ts and no karma.conf.js. The whole test target in angular.json is:
  //   "test": { "builder": "@angular/build:unit-test", "options": { "runnerConfig": true } }
  // runnerConfig loads vitest-base.config.mts (made by \`ng generate config vitest\`), used
  // here only for a longer testTimeout. tsconfig.spec.json adds "types": ["vitest/globals"],
  // so describe, it, expect and vi need no imports.

  // A spec file starts with the code it tests (status-badge.spec.ts):
  import { TestBed } from '@angular/core/testing';
  import { StatusBadge } from './status-badge';

  describe('StatusBadge', () => {
    it('renders the label with the colour of its tone', async () => {
      const fixture = TestBed.createComponent(StatusBadge);
      // …
    });
  });
`;

// ── Pattern catalogue ────────────────────────────────────────────────────────────────────────────

/** examples/progress-tracker.spec.ts */
export const serviceSpec = `
  describe('ProgressTracker', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        // Override a dependency for this file: 4 lessons instead of the real 9.
        providers: [{ provide: LESSON_COUNT, useValue: 4 }],
      });
    });

    it('derives the percentage from the completed lessons', () => {
      const tracker = TestBed.inject(ProgressTracker);

      tracker.complete('signals');
      tracker.complete('signals'); // completing a lesson twice counts once
      tracker.complete('forms');

      expect(tracker.completed()).toBe(2);
      expect(tracker.percent()).toBe(50);
    });

    it('starts from zero again after reset()', () => {
      const tracker = TestBed.inject(ProgressTracker);
      tracker.complete('signals');

      tracker.reset();

      expect(tracker.percent()).toBe(0);
    });
  });
`;

/** examples/status-badge.spec.ts */
export const inputsSpec = `
  describe('StatusBadge', () => {
    it('renders the label with the colour of its tone', async () => {
      const fixture = TestBed.createComponent(StatusBadge);
      fixture.componentRef.setInput('label', 'Developer preview');
      fixture.componentRef.setInput('tone', 'preview');
      await fixture.whenStable();

      const badge = (fixture.nativeElement as HTMLElement).querySelector('span');
      expect(badge?.textContent).toContain('Developer preview');
      expect(badge?.classList.contains('bg-amber-100')).toBe(true);
    });

    it('re-renders when an input changes', async () => {
      const fixture = TestBed.createComponent(StatusBadge);
      fixture.componentRef.setInput('label', 'Stable');
      await fixture.whenStable();

      fixture.componentRef.setInput('tone', 'deprecated');
      await fixture.whenStable();

      const badge = (fixture.nativeElement as HTMLElement).querySelector('span');
      expect(badge?.classList.contains('bg-rose-100')).toBe(true);
      expect(badge?.classList.contains('bg-emerald-100')).toBe(false);
    });
  });
`;

/** The same tests in older Angular versions. */
export const inputsThen = `
  describe('StatusBadgeComponent', () => {
    let fixture: ComponentFixture<StatusBadgeComponent>;
    let component: StatusBadgeComponent;

    beforeEach(async(() => {
      TestBed.configureTestingModule({
        declarations: [StatusBadgeComponent],
      }).compileComponents();
    }));

    beforeEach(() => {
      fixture = TestBed.createComponent(StatusBadgeComponent);
      component = fixture.componentInstance;
    });

    it('renders the label with the colour of its tone', () => {
      component.label = 'Developer preview';
      component.tone = 'preview';
      fixture.detectChanges(); // nothing renders until you ask

      const badge = fixture.nativeElement.querySelector('span');
      expect(badge.textContent).toContain('Developer preview');
      expect(badge.classList.contains('bg-amber-100')).toBe(true);
    });

    it('re-renders when an input changes', () => {
      component.label = 'Stable';
      fixture.detectChanges();

      component.tone = 'deprecated';
      fixture.detectChanges(); // ...and again after every change

      const badge = fixture.nativeElement.querySelector('span');
      expect(badge.classList.contains('bg-rose-100')).toBe(true);
      expect(badge.classList.contains('bg-emerald-100')).toBe(false);
    });
  });
`;

/** examples/feedback-buttons.spec.ts */
export const outputSpec = `
  describe('FeedbackButtons', () => {
    it('emits the chosen feedback through its output', async () => {
      const fixture = TestBed.createComponent(FeedbackButtons);
      await fixture.whenStable();
      const onFeedback = vi.fn();
      fixture.componentInstance.feedback.subscribe(onFeedback);

      const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
      buttons[1].click();

      expect(onFeedback).toHaveBeenCalledTimes(1);
      expect(onFeedback).toHaveBeenCalledWith('not-helpful');
    });
  });
`;

/** examples/stepper.spec.ts */
export const modelSpec = `
  /** A tiny host, so the test uses [(value)] exactly like a real parent template. */
  @Component({
    imports: [Stepper],
    template: '<app-stepper [(value)]="guests" [max]="3" label="guests" />',
  })
  class StepperHost {
    readonly guests = signal(2);
  }

  describe('Stepper', () => {
    it('syncs [(value)] in both directions', async () => {
      const fixture = TestBed.createComponent(StepperHost);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      const [decrease, increase] = Array.from(el.querySelectorAll('button'));

      increase.click(); // child to parent
      await fixture.whenStable();
      expect(fixture.componentInstance.guests()).toBe(3);
      expect(increase.disabled).toBe(true); // max reached

      fixture.componentInstance.guests.set(0); // parent to child
      await fixture.whenStable();
      expect(el.querySelector('output')?.textContent).toContain('0');
      expect(decrease.disabled).toBe(true);
    });

    it('also works without a host, through twoWayBinding()', async () => {
      const guests = signal(5);
      const fixture = TestBed.createComponent(Stepper, {
        bindings: [twoWayBinding('value', guests)],
      });
      await fixture.whenStable();

      (fixture.nativeElement as HTMLElement).querySelectorAll('button')[0].click();
      await fixture.whenStable();

      expect(guests()).toBe(4);
    });
  });
`;

/** examples/feature-client.spec.ts */
export const httpClientSpec = `
  describe('FeatureClient', () => {
    let httpTesting: HttpTestingController;
    let client: FeatureClient;

    beforeEach(() => {
      TestBed.configureTestingModule({
        // Order matters: the testing backend replaces the real one.
        providers: [provideHttpClient(), provideHttpClientTesting()],
      });
      httpTesting = TestBed.inject(HttpTestingController);
      client = TestBed.inject(FeatureClient);
    });

    // Fails the test if a request was made that no test expected (or one was never answered).
    afterEach(() => httpTesting.verify());

    it('GETs one feature by id', () => {
      let result: AngularFeature | undefined;
      client.getFeature('signals').subscribe((feature) => (result = feature));

      const request = httpTesting.expectOne('/api/features/signals');
      expect(request.request.method).toBe('GET');
      request.flush(SIGNALS);

      expect(result).toEqual(SIGNALS);
    });

    // …

    it('reports server errors as HttpErrorResponse', () => {
      let status = 0;
      client.getFeature('nope').subscribe({
        error: (error: HttpErrorResponse) => (status = error.status),
      });

      httpTesting
        .expectOne('/api/features/nope')
        .flush({ message: 'Not found' }, { status: 404, statusText: 'Not Found' });

      expect(status).toBe(404);
    });
  });
`;

/** examples/feature-card.spec.ts (same beforeEach and afterEach as the HttpClient example) */
export const httpResourceSpec = `
  it('shows the feature once the request is answered', async () => {
    const fixture = TestBed.createComponent(FeatureCard);
    fixture.componentRef.setInput('featureId', 'signals');
    // Not whenStable() yet: an unanswered request keeps the app unstable, so it would never
    // resolve. TestBed.tick() renders synchronously, which also sends the resource's request.
    TestBed.tick();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Loading');

    httpTesting
      .expectOne('/api/features/signals')
      .flush({ name: 'Signals', summary: 'Reactive values.' });
    await fixture.whenStable();

    expect(el.querySelector('h3')?.textContent).toContain('Signals');
  });
`;

/** examples/signed-in-guard.spec.ts */
export const guardSpec = `
  describe('signedInGuard', () => {
    // The helper that "ng generate guard" writes: run the guard inside TestBed's injector.
    const executeGuard: CanActivateFn = (...guardParameters) =>
      TestBed.runInInjectionContext(() => signedInGuard(...guardParameters));
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/admin' } as RouterStateSnapshot;

    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideRouter([])] });
    });

    it('lets signed-in users through', () => {
      TestBed.inject(AuthStore).login('Ada');

      expect(executeGuard(route, state)).toBe(true);
    });

    it('redirects everyone else to /login with a return URL', () => {
      const result = executeGuard(route, state);

      expect(result).toBeInstanceOf(UrlTree);
      expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fadmin');
    });
  });
`;

/** A class guard and its test in older Angular versions. */
export const guardThen = `
  describe('AuthGuard', () => {
    let guard: AuthGuard;
    let router: Router;

    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [RouterTestingModule],
        providers: [AuthGuard, AuthService],
      });
      guard = TestBed.get(AuthGuard);
      router = TestBed.get(Router);
    });

    it('lets signed-in users through', () => {
      TestBed.get(AuthService).login('Ada');

      expect(guard.canActivate()).toBe(true);
    });

    it('sends everyone else to /login', () => {
      spyOn(router, 'navigate');

      expect(guard.canActivate()).toBe(false);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
  });
`;

/** examples/lesson-detail.spec.ts */
export const routerSpec = `
  describe('LessonDetail (routed)', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([{ path: 'lessons/:slug', component: LessonDetail }], withComponentInputBinding()),
        ],
      });
    });

    it('receives the path and query parameters as inputs', async () => {
      const harness = await RouterTestingHarness.create();

      const lesson = await harness.navigateByUrl('/lessons/signals?tab=quiz', LessonDetail);

      expect(lesson.slug()).toBe('signals');
      expect(harness.routeNativeElement?.textContent).toContain('Lesson: signals');
      expect(harness.routeNativeElement?.textContent).toContain('Tab: quiz');
    });

    it('updates the inputs when only the URL changes', async () => {
      const harness = await RouterTestingHarness.create('/lessons/signals?tab=quiz');

      await harness.navigateByUrl('/lessons/forms');

      expect(harness.routeNativeElement?.textContent).toContain('Lesson: forms');
      expect(harness.routeNativeElement?.textContent).not.toContain('Tab:');
    });
  });
`;

/** examples/deferred-panel.spec.ts */
export const deferSpec = `
  describe('DeferredPanel (@defer)', () => {
    beforeEach(async () => {
      TestBed.configureTestingModule({
        imports: [DeferredPanel],
        // Manual: triggers never fire on their own; the test picks the state to render.
        // (The default, Playthrough, behaves like a browser.)
        deferBlockBehavior: DeferBlockBehavior.Manual,
      });
      await TestBed.compileComponents();
    });

    it('renders the placeholder, loading and complete states on demand', async () => {
      const fixture = TestBed.createComponent(DeferredPanel);
      await fixture.whenStable();
      const el: HTMLElement = fixture.nativeElement;
      expect(el.querySelector('button')?.textContent).toContain('Show release notes');

      const [deferBlock] = await fixture.getDeferBlocks();

      await deferBlock.render(DeferBlockState.Loading);
      expect(el.textContent).toContain('Loading release notes');

      await deferBlock.render(DeferBlockState.Complete);
      expect(el.textContent).toContain('Release notes loaded.');
      expect(el.querySelector('button')).toBeNull();
    });

    // …
  });
`;

/** examples/signup-form.spec.ts */
export const signalFormsSpec = `
  describe('signupSchema (Signal Forms)', () => {
    // form() takes its injector from the current injection context (or from its options).
    // Inside a component that is automatic; in a plain test, borrow TestBed's injector.
    function createSignupForm(initial: SignupModel = EMPTY_SIGNUP) {
      return TestBed.runInInjectionContext(() => form(signal(initial), signupSchema));
    }

    it('reports empty fields as required', () => {
      const signup = createSignupForm();

      expect(signup.email().errors().map((error) => error.kind)).toEqual(['required']);
      expect(signup.password().errors().map((error) => error.kind)).toEqual(['required']);
      expect(signup().valid()).toBe(false);
    });

    it('checks the email format and the password length', () => {
      const signup = createSignupForm();

      signup.email().value.set('ada@');
      signup.password().value.set('short');

      expect(signup.email().getError('email')?.message).toBe('Enter a valid email address.');
      expect(signup.password().getError('minLength')?.message).toBe('Use at least 8 characters.');
    });

    // …
  });
`;

/** examples/term-search.spec.ts */
export const timersSpec = `
  describe('TermSearch (fake timers)', () => {
    beforeEach(() => vi.useFakeTimers());
    // Always restore real timers, or the next spec file inherits a frozen clock.
    afterEach(() => vi.useRealTimers());

    it('searches only once typing has paused for 300 ms', () => {
      const fixture = TestBed.createComponent(TermSearch);
      const el: HTMLElement = fixture.nativeElement;
      const input = el.querySelector('input') as HTMLInputElement;
      const type = (text: string) => {
        input.value = text;
        input.dispatchEvent(new Event('input'));
      };
      const results = () => Array.from(el.querySelectorAll('li'), (li) => li.textContent?.trim());

      type('sig');
      vi.advanceTimersByTime(200);
      type('signal'); // typing again restarts the 300 ms window
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS - 1);
      // Rendering is scheduled with (fake) timers too, so render synchronously instead of
      // awaiting fixture.whenStable(), which would wait for a clock that never moves.
      TestBed.tick();
      expect(results()).toEqual([]);

      vi.advanceTimersByTime(1);
      TestBed.tick();
      expect(results()).toEqual(['signal()', 'linkedSignal()']);
    });
  });

  describe('TermSearch (real timers)', () => {
    it('can poll with vi.waitFor() until the debounced results appear', async () => {
      const fixture = TestBed.createComponent(TermSearch);
      const el: HTMLElement = fixture.nativeElement;
      const input = el.querySelector('input') as HTMLInputElement;

      input.value = 'resource';
      input.dispatchEvent(new Event('input'));

      // whenStable() only waits for work Angular tracks: rendering, HttpClient requests and other
      // pending tasks. The RxJS debounce timer is invisible to it, so it resolves too early.
      await fixture.whenStable();
      expect(el.querySelectorAll('li').length).toBe(0);

      // vi.waitFor() re-runs the callback every 50 ms (for up to 1 s) until it stops throwing.
      await vi.waitFor(() => {
        expect(el.querySelectorAll('li').length).toBe(2);
      });
    });
  });
`;

/** The same component tested with zone.js in older Angular versions. */
export const timersThen = `
  it('searches only once typing has paused for 300 ms', fakeAsync(() => {
    type('sig');
    tick(200);
    type('signal'); // typing again restarts the 300 ms window
    tick(299);
    fixture.detectChanges();
    expect(results()).toEqual([]);

    tick(1);
    fixture.detectChanges();
    expect(results()).toEqual(['signal()', 'linkedSignal()']);
  }));

  it('shows the results once the app is stable', async(() => {
    type('resource');

    // zone.js tracked the debounce timer, so whenStable() waited for it.
    fixture.whenStable().then(() => {
      fixture.detectChanges();
      expect(results().length).toBe(2);
    });
  }));
`;
