import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By, Title } from '@angular/platform-browser';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ActivityLog } from '../../core/activity-log/activity-log';
import { AuthStore } from '../../core/auth/auth-store';
import { authTokenInterceptor } from '../../core/http/auth-token-interceptor';
import { fakeBackendInterceptor } from '../../core/http/fake-backend-interceptor';
import { HttpLabSettings } from '../../core/http/http-lab-settings';
import { loggingInterceptor } from '../../core/http/logging-interceptor';
import { retryInterceptor } from '../../core/http/retry-interceptor';
import { unauthorizedInterceptor } from '../../core/http/unauthorized-interceptor';
import { AdminPanel } from './pages/admin-panel';
import { DraftEditor } from './pages/draft-editor';
import { FeatureDetail } from './pages/feature-detail';
import { FeatureList, SEARCH_DEBOUNCE_MS } from './pages/feature-list';
import { LoginPage } from './pages/login-page';
import { RoutingLab } from './routing-lab';
import { ROUTING_LAB_ROUTES } from './routing.routes';

/** Whitespace-normalised text, so assertions do not depend on the templates' line breaks. */
function textOf(element: Element | null | undefined): string {
  return (element?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function buttonNamed(container: Element, name: string): HTMLButtonElement {
  const match = Array.from(container.querySelectorAll('button')).find((button) => textOf(button) === name);
  if (!match) {
    throw new Error(`No button named "${name}"`);
  }
  return match;
}

function linkContaining(container: Element, text: string): HTMLAnchorElement {
  const match = Array.from(container.querySelectorAll('a')).find((link) => textOf(link).includes(text));
  if (!match) {
    throw new Error(`No link containing "${text}"`);
  }
  return match;
}

/** The control a `<label for>` starting with `label` points at. */
function fieldLabelled<T extends HTMLElement>(container: Element, label: string): T {
  const labelElement = Array.from(container.querySelectorAll('label')).find((l) => textOf(l).startsWith(label));
  const control = labelElement ? container.querySelector<T>(`#${labelElement.htmlFor}`) : null;
  if (!control) {
    throw new Error(`No field labelled "${label}"`);
  }
  return control;
}

function typeInto(control: HTMLInputElement | HTMLTextAreaElement, value: string): void {
  control.value = value;
  control.dispatchEvent(new Event('input'));
}

/**
 * Integration tests: the lab's real route table, guards, resolvers, lazy pages and interceptor
 * chain, driven through the router like a user would. Only the network is fake (the app's own
 * fake backend, with its latency set to 0).
 *
 * The pages are child routes rendered in RoutingLab's nested <router-outlet>, so the harness's
 * root outlet holds RoutingLab and the pages are found with By.directive().
 *
 * `fixture.whenStable()` waits for pending navigations AND HTTP requests (both register
 * PendingTasks), except while a navigation is paused on the leave prompt: those steps poll with
 * vi.waitFor() instead.
 */
describe('ROUTING_LAB_ROUTES', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        // Mounted under /routing, like app.routes.ts does with loadChildren.
        provideRouter([{ path: 'routing', children: ROUTING_LAB_ROUTES }], withComponentInputBinding()),
        // The same chain as app.config.ts.
        provideHttpClient(
          withInterceptors([
            authTokenInterceptor,
            loggingInterceptor,
            unauthorizedInterceptor,
            retryInterceptor,
            fakeBackendInterceptor,
          ]),
        ),
      ],
    });
    TestBed.inject(HttpLabSettings).latencyMs.set(0);
    router = TestBed.inject(Router);
    harness = await RouterTestingHarness.create();
    // Runtime errors (for example NG0600 or a failed afterNextRender callback) are reported
    // through console.error; none are expected in these flows.
    vi.spyOn(console, 'error');
  });

  afterEach(() => {
    try {
      expect(console.error).not.toHaveBeenCalled();
    } finally {
      // A throwing afterEach skips the outer hooks, including the CLI setup file's TestBed teardown.
      vi.restoreAllMocks();
      TestBed.resetTestingModule();
    }
  });

  /** Navigates, then waits for the page's requests and rendering to settle. */
  async function open(url: string): Promise<void> {
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
  }

  /** A routed page component, rendered inside the lab shell's nested outlet. */
  function routedPage<T>(type: Type<T>): { instance: T; element: HTMLElement } {
    const debugElement = harness.fixture.debugElement.query(By.directive(type));
    if (!debugElement) {
      throw new Error(`${type.name} is not rendered`);
    }
    return { instance: debugElement.componentInstance, element: debugElement.nativeElement };
  }

  describe('shell and child routes', () => {
    it('redirects /routing to the feature catalogue, inside the lab shell', async () => {
      await open('/routing');

      expect(router.url).toBe('/routing/features');
      expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(RoutingLab);
      expect(textOf(routedPage(FeatureList).element.querySelector('h3'))).toBe('Feature catalogue');
      const nav = harness.fixture.nativeElement.querySelector('nav[aria-label="Routing lab"]');
      expect(linkContaining(nav, 'Feature catalogue').getAttribute('aria-current')).toBe('page');
      expect(linkContaining(nav, 'Admin area').hasAttribute('aria-current')).toBe(false);
    });

    it('shows a pending hint while a slow resolver holds the navigation', async () => {
      await open('/routing/features');
      TestBed.inject(HttpLabSettings).latencyMs.set(800);
      const hint = () =>
        textOf(harness.fixture.nativeElement.querySelector('nav[aria-label="Routing lab"] + p[role="status"]'));

      const navigation = router.navigateByUrl('/routing/features/signals');

      await vi.waitFor(() => expect(hint()).toContain('Navigating to /routing/features/signals'));
      // The resolver has not finished, so the old page is still shown.
      expect(routedPage(FeatureList)).toBeTruthy();
      expect(await navigation).toBe(true);
      await harness.fixture.whenStable();
      expect(hint()).toBe('');
      expect(routedPage(FeatureDetail)).toBeTruthy();
    });

    it('logs router events, the resolver and the HTTP calls it triggers', async () => {
      await open('/routing/features');
      await open('/routing/features/signals');

      const lines = TestBed.inject(ActivityLog)
        .entries()
        .map((entry) => `${entry.source}: ${entry.message}`);
      expect(lines).toContainEqual(expect.stringMatching(/^router: NavigationStart #\d+ \/routing\/features\/signals$/));
      expect(lines).toContain('resolver: featureResolver: fetching "signals" while the router waits');
      expect(lines).toContainEqual(expect.stringMatching(/^http: → #\d+ GET \/api\/features\/signals$/));
      expect(lines).toContain('resolver: featureResolver: resolved "Signals: signal() and computed()"');
      expect(lines).toContainEqual(expect.stringMatching(/^router: NavigationEnd #\d+ \/routing\/features\/signals$/));
    });
  });

  describe('feature catalogue (query params as inputs)', () => {
    it('binds ?q=, ?category= and ?sort= to the inputs, through their transforms', async () => {
      await open('/routing/features?q=signal&category=forms&sort=version');
      const { instance, element } = routedPage(FeatureList);

      expect(instance.q()).toBe('signal');
      expect(instance.category()).toBe('Forms');
      expect(instance.sort()).toBe('version');
      expect(fieldLabelled<HTMLInputElement>(element, 'Search').value).toBe('signal');
      expect(fieldLabelled<HTMLSelectElement>(element, 'Category').value).toBe('Forms');
      expect(element.querySelector<HTMLInputElement>('input[type="radio"][value="version"]')?.checked).toBe(true);
      expect(Array.from(element.querySelectorAll('li a'), (link) => textOf(link))).toEqual(['Signal Forms']);
      expect(textOf(element.querySelector('p[role="status"]'))).toBe('1 feature found.');
    });

    it('uses the defaults when the query params are missing or invalid', async () => {
      await open('/routing/features?category=cooking&sort=popularity');
      const { instance } = routedPage(FeatureList);

      expect(instance.q()).toBe('');
      expect(instance.category()).toBeUndefined();
      expect(instance.sort()).toBe('name');
    });

    it('writes the controls to the URL, and "Clear filters" resets them', async () => {
      await open('/routing/features');
      const { instance, element } = routedPage(FeatureList);

      const category = fieldLabelled<HTMLSelectElement>(element, 'Category');
      category.value = 'Routing';
      category.dispatchEvent(new Event('change'));
      await harness.fixture.whenStable();
      element.querySelector<HTMLInputElement>('input[type="radio"][value="version"]')?.click();
      await harness.fixture.whenStable();

      expect(router.url).toBe('/routing/features?category=Routing&sort=version');
      expect(instance.category()).toBe('Routing');
      const badges = Array.from(element.querySelectorAll('li > div > span'), (badge) => textOf(badge));
      expect(badges.length).toBeGreaterThan(0);
      expect(badges.every((badge) => badge.startsWith('Routing · since v'))).toBe(true);

      buttonNamed(element, 'Clear filters').click();
      await harness.fixture.whenStable();

      expect(router.url).toBe('/routing/features');
      expect(instance.category()).toBeUndefined();
      expect(category.value).toBe('');
      // The button is now disabled, so focus moved on to the search box rather than to <body>.
      expect(document.activeElement).toBe(fieldLabelled(element, 'Search'));
    });

    it('recovers from a failed load with "Try again", keeping focus on the page', async () => {
      const settings = TestBed.inject(HttpLabSettings);
      settings.failureMode.set('always');
      await open('/routing/features');
      const { element } = routedPage(FeatureList);
      expect(textOf(element.querySelector('p[role="status"]'))).toBe('The feature list failed to load.');
      expect(textOf(element)).toContain('Could not load the features (503: Simulated outage');

      settings.failureMode.set('off');
      buttonNamed(element, 'Try again').click();
      await harness.fixture.whenStable();

      expect(textOf(element.querySelector('p[role="status"]'))).toMatch(/^\d+ features found\.$/);
      expect(document.activeElement).toBe(element.querySelector('h3'));
    });

    it('writes the search text to ?q= after the typing pause, replacing the history entry', async () => {
      await open('/routing/features');
      const { instance, element } = routedPage(FeatureList);
      const navigate = vi.spyOn(router, 'navigate');

      typeInto(fieldLabelled<HTMLInputElement>(element, 'Search'), 'router');
      expect(navigate).not.toHaveBeenCalled();

      await vi.waitFor(() => expect(navigate).toHaveBeenCalledTimes(1));
      expect(navigate.mock.calls[0][1]).toMatchObject({
        queryParams: { q: 'router', missing: null, failed: null },
        queryParamsHandling: 'merge',
        replaceUrl: true,
        scroll: 'manual',
      });
      await harness.fixture.whenStable();
      expect(router.url).toBe('/routing/features?q=router');
      expect(instance.q()).toBe('router');
    });

    it('does not let a pending search write cancel a navigation to another page', async () => {
      await open('/routing/features');
      const { element } = routedPage(FeatureList);
      // Slower than the typing pause, so the resolver still holds the navigation when it ends.
      TestBed.inject(HttpLabSettings).latencyMs.set(SEARCH_DEBOUNCE_MS + 200);

      typeInto(fieldLabelled<HTMLInputElement>(element, 'Search'), 'sig');
      const navigation = router.navigateByUrl('/routing/features/signals');

      expect(await navigation).toBe(true);
      await harness.fixture.whenStable();
      expect(router.url).toBe('/routing/features/signals');
      expect(routedPage(FeatureDetail)).toBeTruthy();
    });

    it('drops an unsent search when leaving, so the box matches the URL if a redirect comes back', async () => {
      await open('/routing/features');
      const { instance, element } = routedPage(FeatureList);
      TestBed.inject(HttpLabSettings).latencyMs.set(SEARCH_DEBOUNCE_MS + 200);
      const search = fieldLabelled<HTMLInputElement>(element, 'Search');

      typeInto(search, 'sig');
      void router.navigateByUrl('/routing/features/does-not-exist');
      await vi.waitFor(() => expect(router.url).toBe('/routing/features?missing=does-not-exist'));
      await harness.fixture.whenStable();

      expect(routedPage(FeatureList).instance).toBe(instance);
      expect(instance.q()).toBe('');
      expect(search.value).toBe('');
    });

    it('applies the search at once on Enter (form submit)', async () => {
      await open('/routing/features');
      const { instance, element } = routedPage(FeatureList);

      typeInto(fieldLabelled<HTMLInputElement>(element, 'Search'), 'zone');
      element.querySelector('form')?.requestSubmit();
      await harness.fixture.whenStable();

      expect(router.url).toBe('/routing/features?q=zone');
      expect(instance.q()).toBe('zone');
    });

    it('keeps newer typing when the URL catches up with an earlier search', async () => {
      await open('/routing/features');
      const { element } = routedPage(FeatureList);
      const search = fieldLabelled<HTMLInputElement>(element, 'Search');

      typeInto(search, 'rou');
      element.querySelector('form')?.requestSubmit();
      typeInto(search, 'router'); // typed while the ?q=rou navigation is still running
      await harness.fixture.whenStable();

      expect(router.url).toBe('/routing/features?q=rou');
      expect(search.value).toBe('router');
      await vi.waitFor(() => expect(router.url).toBe('/routing/features?q=router'));
      await harness.fixture.whenStable();
    });

    it('shows a ?q= that comes back through Back/Forward, even one the box wrote itself', async () => {
      await open('/routing/features');
      const { element } = routedPage(FeatureList);
      const search = fieldLabelled<HTMLInputElement>(element, 'Search');

      typeInto(search, 'router');
      element.querySelector('form')?.requestSubmit();
      await harness.fixture.whenStable();
      buttonNamed(element, 'Clear filters').click();
      await harness.fixture.whenStable();
      expect(search.value).toBe('');

      // What Back does, as far as the component can tell: ?q=router again.
      await open('/routing/features?q=router');

      expect(search.value).toBe('router');
    });

    it('shows the 404 message from featureResolver\'s RedirectCommand, and dismisses it', async () => {
      await open('/routing/features');
      const { instance, element } = routedPage(FeatureList);

      linkContaining(element, 'open a feature that does not exist').click();
      await harness.fixture.whenStable();

      expect(router.url).toBe('/routing/features?missing=does-not-exist');
      // Same route config, so the router reused the list component and only updated its inputs.
      expect(routedPage(FeatureList).instance).toBe(instance);
      expect(instance.missing()).toBe('does-not-exist');
      expect(textOf(element.querySelector('[role="status"]'))).toContain('There is no feature "does-not-exist".');

      buttonNamed(element, 'Dismiss message').click();
      await harness.fixture.whenStable();

      expect(router.url).toBe('/routing/features');
      expect(textOf(element.querySelector('[role="status"]'))).toBe('');
      // The focused button is gone, so focus moved to the page heading instead of <body>.
      expect(document.activeElement).toBe(element.querySelector('h3'));
    });
  });

  describe('feature detail (path param + resolver)', () => {
    it('renders the feature resolved before activation, with a title from the title resolver', async () => {
      await open('/routing/features/signals');
      const { instance, element } = routedPage(FeatureDetail);

      expect(instance.id()).toBe('signals');
      expect(instance.feature().name).toBe('Signals: signal() and computed()');
      expect(textOf(element.querySelector('h3'))).toBe('Signals: signal() and computed()');
      expect(TestBed.inject(Title).getTitle()).toBe('Feature "signals" · Routing lab');
    });

    it('reuses the same component instance when "Next" changes only the :id param', async () => {
      await open('/routing/features/signals');
      const { instance, element } = routedPage(FeatureDetail);
      expect(textOf(element)).toContain('it has shown 1 feature so far');

      linkContaining(element, 'Next').click();
      await harness.fixture.whenStable();

      expect(routedPage(FeatureDetail).instance).toBe(instance);
      expect(instance.id()).not.toBe('signals');
      expect(router.url).toBe(`/routing/features/${instance.id()}`);
      expect(textOf(element.querySelector('h3'))).toBe(instance.feature().name);
      expect(textOf(element)).toContain('it has shown 2 features so far');
      const orderRequests = TestBed.inject(ActivityLog)
        .entries()
        .filter((entry) => /GET \/api\/features\?sort=name$/.test(entry.message));
      expect(orderRequests).toHaveLength(1);
    });
  });

  describe('admin area (canMatch + canActivate + interceptors)', () => {
    it('sends a signed-out user to the login page, then back to the admin area after signing in', async () => {
      await open('/routing/admin');

      expect(router.url).toBe('/routing/login?returnUrl=%2Frouting%2Fadmin');
      const login = routedPage(LoginPage);
      expect(login.instance.returnUrl()).toBe('/routing/admin');
      expect(textOf(login.element)).toContain('After signing in you will go to /routing/admin');

      typeInto(fieldLabelled<HTMLInputElement>(login.element, 'Display name'), 'Grace');
      login.element.querySelector<HTMLInputElement>('input[type="radio"][value="admin"]')?.click();
      login.element.querySelector('form')?.requestSubmit();
      await vi.waitFor(() => expect(router.url).toBe('/routing/admin'));
      await harness.fixture.whenStable();

      const admin = routedPage(AdminPanel);
      // canMatch let an admin match the first "admin" config, whose static data says so.
      expect(admin.instance.variant()).toBe('admin');
      expect(textOf(admin.element.querySelector('[role="status"]'))).toBe('200 OK: admin stats loaded.');
      expect(admin.element.querySelector('table caption')?.textContent).toContain('generated for Grace');
    });

    it('lets a viewer in through authGuard, but the API answers 403', async () => {
      TestBed.inject(AuthStore).login('Ada', 'viewer');
      await open('/routing/admin');

      const admin = routedPage(AdminPanel);
      expect(admin.instance.variant()).toBe('signed-in');
      expect(textOf(admin.element.querySelector('[role="status"]'))).toBe(
        '403 Forbidden: viewers may not read the stats.',
      );
    });

    it('signs the user out on a 401, and authGuard blocks the next visit', async () => {
      const auth = TestBed.inject(AuthStore);
      auth.login('Ada', 'viewer');
      await open('/routing/admin');
      const admin = routedPage(AdminPanel);

      auth.expireSession();
      buttonNamed(admin.element, 'Reload stats').click();
      await harness.fixture.whenStable();

      expect(textOf(admin.element.querySelector('[role="status"]'))).toBe('401 Unauthorized.');
      expect(auth.isLoggedIn()).toBe(false);
      expect(textOf(admin.element)).toContain('unauthorizedInterceptor saw the 401');

      await open('/routing/features');
      await open('/routing/admin');
      expect(router.url).toBe('/routing/login?returnUrl=%2Frouting%2Fadmin');
    });

    it('keeps explaining that 401 correctly after signing in again, and asks for a reload', async () => {
      const auth = TestBed.inject(AuthStore);
      auth.login('Ada', 'viewer');
      await open('/routing/admin');
      const admin = routedPage(AdminPanel);
      auth.expireSession();
      buttonNamed(admin.element, 'Reload stats').click();
      await harness.fixture.whenStable();
      expect(auth.isLoggedIn()).toBe(false);

      // Signing in from the control panel does not change what the last request was sent with.
      auth.login('Grace', 'admin');
      await harness.fixture.whenStable();

      const text = textOf(admin.element);
      expect(text).toContain('unauthorizedInterceptor saw the 401');
      expect(text).not.toContain('no Authorization header');
      expect(text).toContain('Your session changed after this request was sent.');
    });

    it('asks for a reload when someone signs in after a 401 sent without a token', async () => {
      const auth = TestBed.inject(AuthStore);
      auth.login('Ada', 'viewer');
      await open('/routing/admin');
      const admin = routedPage(AdminPanel);
      auth.logout();
      buttonNamed(admin.element, 'Reload stats').click();
      await harness.fixture.whenStable();
      expect(textOf(admin.element)).toContain('The request had no Authorization header');

      auth.login('Grace', 'admin');
      await harness.fixture.whenStable();

      expect(textOf(admin.element)).toContain('Your session changed after this request was sent.');
    });

    it('ignores an unsafe returnUrl and goes to the admin area instead', async () => {
      await open('/routing/login?returnUrl=https:%2F%2Fevil.example');
      const login = routedPage(LoginPage);
      expect(textOf(login.element)).toContain('Ignoring returnUrl=https://evil.example');

      typeInto(fieldLabelled<HTMLInputElement>(login.element, 'Display name'), 'Ada');
      login.element.querySelector('form')?.requestSubmit();
      await vi.waitFor(() => expect(router.url).toBe('/routing/admin'));
      await harness.fixture.whenStable();
    });

    it('does not sign in with an empty name, and shows why', async () => {
      await open('/routing/login');
      const login = routedPage(LoginPage);

      login.element.querySelector('form')?.requestSubmit();
      await harness.fixture.whenStable();

      const name = fieldLabelled<HTMLInputElement>(login.element, 'Display name');
      expect(TestBed.inject(AuthStore).isLoggedIn()).toBe(false);
      expect(name.getAttribute('aria-invalid')).toBe('true');
      const errorId = name.getAttribute('aria-describedby') ?? '';
      expect(textOf(login.element.querySelector(`#${errorId}`))).toBe('Enter a display name.');
      // onInvalid moved focus to the field, so a screen reader announces the error.
      expect(document.activeElement).toBe(name);
      expect(router.url).toBe('/routing/login');
    });
  });

  describe('draft editor (canDeactivate)', () => {
    const prompt = (editor: HTMLElement) => editor.querySelector('[role="alertdialog"]');
    /** Guard log lines that report a "Stay" answer. */
    const stayLines = () =>
      TestBed.inject(ActivityLog)
        .entries()
        .filter((entry) => entry.source === 'guard' && entry.message.includes('"Stay"'));

    async function openEditorWithChanges(): Promise<{ element: HTMLElement; title: HTMLInputElement }> {
      await open('/routing/editor');
      const { element } = routedPage(DraftEditor);
      const title = fieldLabelled<HTMLInputElement>(element, 'Title');
      typeInto(title, 'Changed title');
      await harness.fixture.whenStable();
      expect(textOf(element)).toContain('Unsaved changes.');
      return { element, title };
    }

    it('asks before leaving; "Stay" cancels the navigation and keeps the edits', async () => {
      const { element, title } = await openEditorWithChanges();

      const navigation = router.navigateByUrl('/routing/features');
      await vi.waitFor(() => expect(prompt(element)).not.toBeNull());
      expect(textOf(prompt(element))).toContain('before it goes to /routing/features');
      await vi.waitFor(() => expect(textOf(document.activeElement)).toBe('Stay on this page'));

      buttonNamed(element, 'Stay on this page').click();

      expect(await navigation).toBe(false);
      expect(router.url).toBe('/routing/editor');
      expect(title.value).toBe('Changed title');
      expect(document.activeElement).toBe(title);
      await harness.fixture.whenStable();
      expect(prompt(element)).toBeNull();
    });

    it('a second navigation while the prompt has focus replaces it; "Stay" still returns focus to the page', async () => {
      const { element, title } = await openEditorWithChanges();

      const first = router.navigateByUrl('/routing/features');
      await vi.waitFor(() => expect(textOf(document.activeElement)).toBe('Stay on this page'));
      // For example Back, pressed while focus is on the prompt's "Stay" button.
      const second = router.navigateByUrl('/routing/login');
      await vi.waitFor(() => expect(textOf(prompt(element))).toContain('before it goes to /routing/login'));
      expect(await first).toBe(false);
      // The router dropped the first navigation itself; nobody answered "Stay" to it.
      expect(stayLines()).toEqual([]);

      buttonNamed(element, 'Stay on this page').click();

      expect(await second).toBe(false);
      await vi.waitFor(() => expect(stayLines()).toHaveLength(1));
      await harness.fixture.whenStable();
      expect(prompt(element)).toBeNull();
      expect(document.activeElement).toBe(title);
    });

    it('closes the prompt when a newer navigation cancels the waiting one without reaching the guard', async () => {
      const { element } = await openEditorWithChanges();
      const navigation = router.navigateByUrl('/routing/features');
      await vi.waitFor(() => expect(prompt(element)).not.toBeNull());

      // The current URL again (like clicking this page's own link): the router skips it, and starting
      // it still cancelled the navigation the prompt was holding.
      expect(await router.navigateByUrl('/routing/editor')).toBe(false);
      expect(await navigation).toBe(false);
      await harness.fixture.whenStable();

      expect(prompt(element)).toBeNull();
      expect(router.url).toBe('/routing/editor');
      expect(textOf(element)).toContain('Unsaved changes.');
      expect(stayLines()).toEqual([]);
    });

    it('does not log "Stay" for an open prompt when the page is left without asking', async () => {
      const { element } = await openEditorWithChanges();
      const first = router.navigateByUrl('/routing/features');
      await vi.waitFor(() => expect(prompt(element)).not.toBeNull());

      // The prompt is not modal: saving is still possible, after which leaving needs no answer.
      element.querySelector('form')?.requestSubmit();
      await vi.waitFor(() => expect(textOf(element)).toContain('All changes saved.'));
      expect(await router.navigateByUrl('/routing/login')).toBe(true);
      expect(await first).toBe(false);
      await harness.fixture.whenStable();

      expect(router.url).toBe('/routing/login');
      expect(stayLines()).toEqual([]);
    });

    it('does not save an empty title, and moves focus to it', async () => {
      const { element, title } = await openEditorWithChanges();
      typeInto(title, '');

      element.querySelector('form')?.requestSubmit();
      await harness.fixture.whenStable();

      expect(textOf(element)).toContain('Give the draft a title.');
      expect(textOf(element)).toContain('Unsaved changes.');
      expect(document.activeElement).toBe(title);
    });

    it('treats Escape as "Stay"', async () => {
      const { element } = await openEditorWithChanges();

      const navigation = router.navigateByUrl('/routing/login');
      await vi.waitFor(() => expect(prompt(element)).not.toBeNull());
      prompt(element)?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

      expect(await navigation).toBe(false);
      expect(router.url).toBe('/routing/editor');
    });

    it('"Leave anyway" lets the navigation continue', async () => {
      const { element } = await openEditorWithChanges();

      const navigation = router.navigateByUrl('/routing/features');
      await vi.waitFor(() => expect(prompt(element)).not.toBeNull());
      buttonNamed(element, 'Leave anyway (discard changes)').click();

      expect(await navigation).toBe(true);
      await harness.fixture.whenStable();
      expect(router.url).toBe('/routing/features');
    });

    it('does not ask again after "Leave anyway" when a later guard redirects the navigation', async () => {
      const { element } = await openEditorWithChanges();

      // Signed out: authGuard (canActivate) runs after this guard and redirects to the login page,
      // which starts a new navigation that runs canDeactivate again.
      void router.navigateByUrl('/routing/admin');
      await vi.waitFor(() => expect(prompt(element)).not.toBeNull());
      buttonNamed(element, 'Leave anyway (discard changes)').click();

      await vi.waitFor(() => expect(router.url).toBe('/routing/login?returnUrl=%2Frouting%2Fadmin'));
      await harness.fixture.whenStable();
      const guardLines = TestBed.inject(ActivityLog)
        .entries()
        .filter((entry) => entry.message.startsWith('unsavedChangesGuard'))
        .map((entry) => entry.message);
      expect(guardLines.at(-1)).toBe(
        'unsavedChangesGuard: nothing unsaved, leaving for /routing/login?returnUrl=%2Frouting%2Fadmin',
      );
    });

    it('leaves without asking once saved, and the route-scoped DraftStore keeps the draft', async () => {
      const first = await openEditorWithChanges();

      first.element.querySelector('form')?.requestSubmit();
      await harness.fixture.whenStable();
      expect(textOf(first.element)).toContain('All changes saved.');
      expect(buttonNamed(first.element, 'Save draft').getAttribute('aria-disabled')).toBe('true');

      await open('/routing/features');
      expect(router.url).toBe('/routing/features');
      await open('/routing/editor');

      const second = routedPage(DraftEditor);
      expect(second.element).not.toBe(first.element);
      expect(fieldLabelled<HTMLInputElement>(second.element, 'Title').value).toBe('Changed title');
      expect(textOf(second.element)).toContain('saved 1 time');
    });
  });
});
