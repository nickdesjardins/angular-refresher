import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BetaArea, FeatureFlagsDemo, FlagReadout } from './feature-flags-demo';
import { FEATURE_FLAGS, FeatureFlags } from './feature-flags';
import { KeyValueStore, SessionStorageStore } from './key-value-store';
import { SlugPipeline } from './slug-pipeline';
import { StoreDemo } from './store-demo';
import { TEXT_PLUGINS } from './text-plugins';

const TEST_FLAGS: FeatureFlags = { newCheckout: true, betaBadges: false, source: 'a TestBed override' };

function buttonByText(root: HTMLElement, text: string): HTMLButtonElement {
  const button = Array.from(root.querySelectorAll('button')).find((candidate) =>
    candidate.textContent?.includes(text),
  );
  if (!button) {
    throw new Error(`No button containing "${text}"`);
  }
  return button;
}

describe('FEATURE_FLAGS (InjectionToken with a root factory)', () => {
  it('provides the factory default without any registration', () => {
    expect(TestBed.inject(FEATURE_FLAGS)).toEqual({
      newCheckout: false,
      betaBadges: false,
      source: 'the root factory (app default)',
    });
  });

  it('can be overridden for a whole test with TestBed providers', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: FEATURE_FLAGS, useValue: TEST_FLAGS }] });
    const fixture = TestBed.createComponent(FlagReadout);
    fixture.componentRef.setInput('label', 'Under test');
    await fixture.whenStable();
    const text: string = fixture.nativeElement.textContent;

    expect(text).toContain('a TestBed override');
    expect(text).toContain('One-click checkout');
    expect(text).not.toContain('Beta');
  });

  it("is overridden by a component's providers inside that component only", async () => {
    const fixture = TestBed.createComponent(FeatureFlagsDemo);
    await fixture.whenStable();
    const [outside, inside] = Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('app-flag-readout'),
    );

    expect(outside.textContent).toContain('the root factory (app default)');
    expect(outside.textContent).toContain('Classic checkout');
    expect(inside.textContent).toContain('useValue in BetaArea providers');
    expect(inside.textContent).toContain('One-click checkout');
    expect(inside.textContent).toContain('Beta');
  });

  it("lets a test replace a component's own provider with overrideComponent()", async () => {
    TestBed.overrideComponent(BetaArea, {
      set: { providers: [{ provide: FEATURE_FLAGS, useValue: TEST_FLAGS }] },
    });
    const fixture = TestBed.createComponent(BetaArea);
    await fixture.whenStable();
    const inside: HTMLElement = fixture.nativeElement.querySelector('app-flag-readout');

    expect(inside.textContent).toContain('a TestBed override');
  });
});

describe('KeyValueStore (@Service with a factory)', () => {
  afterEach(() => sessionStorage.clear());

  it('creates the sessionStorage implementation in the browser', () => {
    const store = TestBed.inject(KeyValueStore);

    expect(store).toBeInstanceOf(SessionStorageStore);
    store.write('greeting', 'hello');
    expect(sessionStorage.getItem('greeting')).toBe('hello');
    expect(store.read('greeting')).toBe('hello');
  });

  it('creates the in-memory base class on the server', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const store = TestBed.inject(KeyValueStore);

    expect(store).not.toBeInstanceOf(SessionStorageStore);
    expect(store.implementation).toBe('KeyValueStore (in memory)');
    store.write('greeting', 'hello');
    expect(store.read('greeting')).toBe('hello');
    expect(sessionStorage.getItem('greeting')).toBeNull();
  });

  it('StoreDemo saves and loads a note through whichever implementation it received', async () => {
    const fixture = TestBed.createComponent(StoreDemo);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const input = el.querySelector('input')!;
    const status = () => el.querySelector('[role="status"]')?.textContent ?? '';

    input.value = 'Remember the milk';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    buttonByText(el, 'Save note').click();
    await fixture.whenStable();
    expect(status()).toContain('Saved "Remember the milk" with SessionStorageStore');

    // Let the edit render first, exactly as it would between two real user events.
    input.value = 'something else';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    buttonByText(el, 'Load note').click();
    await fixture.whenStable();
    expect(input.value).toBe('Remember the milk');
    expect(status()).toContain('Loaded "Remember the milk"');
  });
});

describe('TEXT_PLUGINS (multi providers)', () => {
  it('collects every multi provider into one array, in registration order', async () => {
    const fixture = TestBed.createComponent(SlugPipeline);
    await fixture.whenStable();

    const plugins = fixture.debugElement.injector.get(TEXT_PLUGINS);
    expect(plugins.map((plugin) => plugin.name)).toEqual([
      'trim',
      'stripAccents',
      'lowercase',
      'hyphenate',
    ]);
    expect(fixture.nativeElement.textContent).toContain('hello-angular-22-dependency-injection');
  });

  it('runs the plugins again whenever the Signal Forms field changes', async () => {
    const fixture = TestBed.createComponent(SlugPipeline);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

    input.value = '  Crème Brûlée & Co.  ';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Slug: creme-brulee-co');
  });

  it('exists only where it is provided (no root default)', () => {
    expect(TestBed.inject(TEXT_PLUGINS, null)).toBeNull();
  });
});
