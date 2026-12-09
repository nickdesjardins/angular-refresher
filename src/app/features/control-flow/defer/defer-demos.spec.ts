import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { EnvironmentProviders, Provider, Type } from '@angular/core';
import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { ANGULAR_FEATURES } from '../../../core/http/fake-data';
import { cheatSheetPreviewRows } from '../control-flow.snippets';
import { DeferHoverDemo } from './defer-hover-demo';
import { DeferInteractionDemo } from './defer-interaction-demo';
import { DeferTimerDemo } from './defer-timer-demo';
import { DeferViewportDemo } from './defer-viewport-demo';
import { DeferWhenDemo } from './defer-when-demo';

const FEATURES_URL = '/api/features?sort=version';

const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

function button(el: HTMLElement, label: string): HTMLButtonElement {
  const found = Array.from(el.querySelectorAll('button')).find((b) => text(b) === label);
  if (!found) {
    throw new Error(`No button labelled "${label}"`);
  }
  return found;
}

/** Messages the deferred components wrote to the shared activity log. */
const deferLog = () =>
  TestBed.inject(ActivityLog)
    .entries()
    .filter((entry) => entry.source === 'defer')
    .map((entry) => entry.message);

/**
 * Manual mode: every @defer block stays in its placeholder (no trigger ever fires) until the
 * test renders a state. compileComponents() loads the blocks' lazy dependencies up front.
 */
async function createManual<T>(
  component: Type<T>,
  providers: (Provider | EnvironmentProviders)[] = [],
): Promise<ComponentFixture<T>> {
  TestBed.configureTestingModule({
    imports: [component],
    providers,
    deferBlockBehavior: DeferBlockBehavior.Manual,
  });
  await TestBed.compileComponents();
  const fixture = TestBed.createComponent(component);
  await fixture.whenStable();
  return fixture;
}

describe('DeferViewportDemo (@defer on viewport; on interaction)', () => {
  it('goes from @placeholder to @loading to the chart', async () => {
    const fixture = await createManual(DeferViewportDemo);
    const el: HTMLElement = fixture.nativeElement;

    expect(text(el)).toContain("@placeholder: the chart's code has not been downloaded yet.");
    expect(el.querySelector('app-feature-chart')).toBeNull();
    expect(deferLog()).toEqual([]);

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Loading);
    expect(text(el)).toContain('@loading: downloading the chart');
    expect(() => button(el, 'Load the chart now')).toThrow(); // the placeholder is gone

    await block.render(DeferBlockState.Complete);
    expect(el.querySelector('svg[role="img"]')?.getAttribute('aria-labelledby')).toBeTruthy();
    // Same numbers as a real table: one row per major version from v14 to v22.
    expect(el.querySelectorAll('app-feature-chart tbody tr').length).toBe(9);
    expect(deferLog()).toEqual([expect.stringContaining('FeatureChart created')]);
  });

  it('renders @error when the chunk cannot be downloaded', async () => {
    const fixture = await createManual(DeferViewportDemo);
    const el: HTMLElement = fixture.nativeElement;
    const [block] = await fixture.getDeferBlocks();

    await block.render(DeferBlockState.Error);
    expect(text(el.querySelector('[role="alert"]'))).toContain("the chart's JavaScript chunk could not be downloaded");
    expect(el.querySelector('app-feature-chart')).toBeNull();
  });

  it('moves focus to the chart heading when the removed "Load" button had focus', async () => {
    const fixture = await createManual(DeferViewportDemo);
    const el: HTMLElement = fixture.nativeElement;
    const load = button(el, 'Load the chart now');
    load.focus();
    expect(document.activeElement).toBe(load);

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    expect(load.isConnected).toBe(false);
    expect(document.activeElement?.tagName).toBe('H4');
    expect(text(document.activeElement)).toContain("Features in this app's catalogue");
  });

  it('also restores focus when the button was clicked without being focused (Safari, some screen readers)', async () => {
    const fixture = await createManual(DeferViewportDemo);
    const el: HTMLElement = fixture.nativeElement;
    button(el, 'Load the chart now').click(); // jsdom's click() does not move focus
    expect(document.activeElement).toBe(document.body);

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    expect(document.activeElement?.tagName).toBe('H4');
  });

  it('leaves focus alone when the chart loads without the button having focus (scrolled into view)', async () => {
    const fixture = await createManual(DeferViewportDemo);
    const [block] = await fixture.getDeferBlocks();

    await block.render(DeferBlockState.Complete);
    expect(document.activeElement).toBe(document.body);
  });

  it('does not steal focus from a control the user moved on to after focusing "Load"', async () => {
    const fixture = await createManual(DeferViewportDemo);
    const el: HTMLElement = fixture.nativeElement;
    button(el, 'Load the chart now').focus(); // the chart is now allowed to take focus...
    const copy = el.querySelector<HTMLButtonElement>('app-code-block button');
    copy?.focus(); // ...but only while focus has nowhere better to be
    expect(document.activeElement).toBe(copy);

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    expect(el.querySelector('app-feature-chart')).not.toBeNull();
    expect(document.activeElement).toBe(copy);
  });
});

describe('DeferInteractionDemo (@defer on interaction; prefetch on hover)', () => {
  let fixture: ComponentFixture<DeferInteractionDemo>;
  let el: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    fixture = await createManual(DeferInteractionDemo, [provideHttpClient(), provideHttpClientTesting()]);
    el = fixture.nativeElement;
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('renders the panel, which then loads its own data with httpResource()', async () => {
    expect(text(el)).toContain('Load the data panel');
    // The panel does not exist yet, so neither does its request.
    http.expectNone(FEATURES_URL);

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Loading);
    expect(text(el)).toContain('@loading: downloading the data panel');

    // render() runs change detection synchronously. (whenStable() would wait for the pending request.)
    await block.render(DeferBlockState.Complete);
    expect(text(el.querySelector('app-feature-data-panel [role="status"]'))).toBe('Fetching the feature list…');
    expect(deferLog()).toEqual([expect.stringContaining('FeatureDataPanel created')]);

    http.expectOne(FEATURES_URL).flush(ANGULAR_FEATURES);
    await fixture.whenStable();
    expect(text(el.querySelector('app-feature-data-panel [role="status"]'))).toBe(
      `${ANGULAR_FEATURES.length} features loaded.`,
    );
    expect(el.querySelectorAll('app-feature-data-panel tbody tr').length).toBe(ANGULAR_FEATURES.length);
  });

  it("shows the panel's own error state, and recovers with Reload data", async () => {
    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);

    http.expectOne(FEATURES_URL).flush('Server error', { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(text(el.querySelector('[role="alert"]'))).toContain('The fake API returned an error.');

    button(el, 'Reload data').click();
    fixture.detectChanges();
    http.expectOne(FEATURES_URL).flush(ANGULAR_FEATURES.slice(0, 3));
    await fixture.whenStable();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(text(el.querySelector('app-feature-data-panel [role="status"]'))).toBe('3 features loaded.');
  });

  it('moves focus from the removed placeholder button to the panel heading', async () => {
    const load = button(el, 'Load the data panel');
    load.focus();

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    expect(text(document.activeElement)).toBe('Angular features, oldest first');

    http.expectOne(FEATURES_URL).flush([]);
  });

  it('does not steal focus when the user already moved on (e.g. Tab fired the keydown trigger)', async () => {
    button(el, 'Load the data panel').focus();
    const copy = el.querySelector<HTMLButtonElement>('app-code-block button');
    copy?.focus();

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    expect(el.querySelector('app-feature-data-panel')).not.toBeNull();
    expect(document.activeElement).toBe(copy);

    http.expectOne(FEATURES_URL).flush([]);
  });
});

describe('DeferHoverDemo (@defer on hover)', () => {
  it('keeps the link in place and renders the preview below it', async () => {
    const fixture = await createManual(DeferHoverDemo, [provideRouter([])]);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/then-vs-now');
    expect(text(el)).toContain('@placeholder: the preview appears once the link above is hovered or focused.');

    const [block] = await fixture.getDeferBlocks();
    await block.render(DeferBlockState.Complete);
    expect(text(el.querySelector('app-cheat-sheet-preview h4'))).toBe('Preview: the Then → Now cheat sheet');
    expect(el.querySelectorAll('app-cheat-sheet-preview dt').length).toBe(cheatSheetPreviewRows.length);
    expect(el.querySelector('a')).not.toBeNull();
    expect(deferLog()).toEqual([expect.stringContaining('CheatSheetPreview created')]);
  });
});

describe('DeferTimerDemo (@defer on timer, inside @if)', () => {
  it('creates a fresh @defer block each time it is armed', async () => {
    const fixture = await createManual(DeferTimerDemo);
    const el: HTMLElement = fixture.nativeElement;
    const status = () => text(el.querySelector('[role="status"]'));

    expect(await fixture.getDeferBlocks()).toHaveLength(0);
    expect(status()).toBe('Not started.');

    button(el, 'Start the 3-second timer').click();
    await fixture.whenStable();
    const blocks = await fixture.getDeferBlocks();
    expect(blocks).toHaveLength(1);
    expect(text(el)).toContain('@placeholder: waiting for the 3-second timer…');

    await blocks[0].render(DeferBlockState.Complete);
    expect(text(el.querySelector('app-feedback-prompt h4'))).toBe('Is this lab useful so far?');

    const yes = button(el, 'Yes');
    yes.click();
    await fixture.whenStable();
    expect(yes.getAttribute('aria-pressed')).toBe('true');
    expect(button(el, 'Not yet').getAttribute('aria-pressed')).toBe('false');
    expect(text(el.querySelector('app-feedback-prompt [role="status"]'))).toContain('Thanks!');

    button(el, 'Reset the timer demo').click();
    await fixture.whenStable();
    expect(el.querySelector('app-feedback-prompt')).toBeNull();
    expect(await fixture.getDeferBlocks()).toHaveLength(0);
    expect(status()).toBe('Not started.');

    // Arming again creates a brand-new block: back to its placeholder (and, in the browser, a new timer).
    button(el, 'Start the 3-second timer').click();
    await fixture.whenStable();
    expect(await fixture.getDeferBlocks()).toHaveLength(1);
    expect(text(el)).toContain('@placeholder: waiting for the 3-second timer…');
    expect(el.querySelector('app-feedback-prompt')).toBeNull();
  });
});

describe('DeferWhenDemo (@defer when ...; prefetch on idle) with real triggers', () => {
  beforeEach(async () => {
    // Playthrough (the default) runs the real triggers, so this test exercises `when` itself.
    TestBed.configureTestingModule({
      imports: [DeferWhenDemo],
      deferBlockBehavior: DeferBlockBehavior.Playthrough,
    });
    await TestBed.compileComponents();
  });

  it('renders once the box is checked, and keeps the widget when it is unchecked (one-time)', async () => {
    const fixture = TestBed.createComponent(DeferWhenDemo);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const consent = el.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(consent).not.toBeNull();

    expect(text(el)).toContain('@placeholder: the widget renders after you agree.');
    expect(el.querySelector('app-discussion-widget')).toBeNull();

    consent?.click();
    await fixture.whenStable();
    expect(el.querySelector('app-discussion-widget')).not.toBeNull();
    expect(deferLog()).toEqual([expect.stringContaining('DiscussionWidget created')]);

    const helpful = el.querySelector<HTMLButtonElement>('app-discussion-widget button');
    helpful?.click();
    await fixture.whenStable();
    expect(helpful?.getAttribute('aria-pressed')).toBe('true');

    consent?.click();
    await fixture.whenStable();
    expect(consent?.checked).toBe(false);
    expect(el.querySelector('app-discussion-widget')).not.toBeNull();
  });
});
