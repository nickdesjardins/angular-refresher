import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActivityLog } from '../../core/activity-log/activity-log';
import { AUTOSAVE_DELAY_MS } from './cart-logger';
import { SignalsLab } from './signals-lab';

/**
 * Page-level tests through the DOM. SignalsLab provides its own CartStore, so only the router
 * (for the in-page links) is needed. Effects run during change detection: `await
 * fixture.whenStable()` or the synchronous `TestBed.tick()` flushes them.
 */
describe('SignalsLab', () => {
  let fixture: ComponentFixture<SignalsLab>;
  let el: HTMLElement;
  let log: ActivityLog;

  const catalog = () => el.querySelector<HTMLElement>('app-product-catalog')!;
  const cartPanel = () => el.querySelector<HTMLElement>('app-cart-panel')!;
  const buttonIn = (root: HTMLElement, text: string) => {
    const button = Array.from(root.querySelectorAll('button')).find((candidate) =>
      candidate.textContent?.includes(text),
    );
    if (!button) {
      throw new Error(`No button containing "${text}"`);
    }
    return button;
  };
  const addKeyboardFromCatalog = () => buttonIn(catalog(), 'to cart: Mechanical keyboard').click();
  const messages = (source: 'effect' | 'signals') =>
    log
      .entries()
      .filter((entry) => entry.source === source)
      .map((entry) => entry.message);

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    log = TestBed.inject(ActivityLog);
    fixture = TestBed.createComponent(SignalsLab);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders one h1 and a table of contents with real in-page links', () => {
    expect(el.querySelectorAll('h1').length).toBe(1);
    const links = el.querySelectorAll<HTMLAnchorElement>('nav[aria-label="On this page"] a');
    expect(links.length).toBe(9);
    expect(links[0].getAttribute('href')).toBe('/signals#playground');
  });

  it('filters the catalog through the UI and announces the count', async () => {
    const search = catalog().querySelector<HTMLInputElement>('input[type="search"]')!;
    const status = () => catalog().querySelector('[role="status"]')?.textContent?.trim();
    const cards = () => catalog().querySelectorAll('app-product-card').length;

    expect(status()).toBe('Showing 12 of 12 products');

    search.value = 'desk';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(cards()).toBe(3);
    expect(status()).toBe('Showing 3 of 12 products');

    const category = catalog().querySelector<HTMLSelectElement>('select')!;
    category.value = 'audio';
    category.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(cards()).toBe(1);
    expect(status()).toBe('Showing 1 of 12 products');

    buttonIn(catalog(), 'Clear filters').click();
    await fixture.whenStable();
    expect(cards()).toBe(12);
    expect(document.activeElement).toBe(search);
  });

  it('runs the effect once as a silent baseline, then logs each cart change', () => {
    // The first run happened during the initial render and logged nothing.
    expect(messages('effect')).toEqual([]);

    addKeyboardFromCatalog();
    // The store's write is logged synchronously; the effect hasn't run yet.
    expect(messages('signals')).toEqual(['lines.update(): added 1 × Mechanical keyboard']);
    expect(messages('effect')).toEqual([]);

    TestBed.tick(); // runs pending effects and change detection
    expect(messages('effect')).toEqual(['Cart changed: 1 item, total $130.38']);
    expect(cartPanel().textContent).toContain('1 item, total $130.38.');
  });

  it('cancels a pending autosave in onCleanup when the cart changes again', () => {
    vi.useFakeTimers();

    addKeyboardFromCatalog();
    TestBed.tick();
    buttonIn(cartPanel(), 'Increase').click(); // the cart line's stepper: quantity 1 → 2
    TestBed.tick();
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);

    expect(messages('effect')).toEqual([
      'Cart changed: 1 item, total $130.38',
      'onCleanup(): pending autosave cancelled',
      'Cart changed: 2 items, total $255.77',
      'Autosaved: 2 items, total $255.77 (simulated)',
    ]);
  });

  it('destroys the effect together with its component', async () => {
    const toggle = buttonIn(el, 'Logging effect');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');

    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(el.querySelector('app-cart-logger')).toBeNull();

    addKeyboardFromCatalog();
    TestBed.tick();
    expect(messages('effect')).toEqual(['CartLogger destroyed by @if, so Angular destroyed its effect too.']);
  });

  it('runs onCleanup when the effect is destroyed, so a pending autosave never fires', () => {
    vi.useFakeTimers();

    addKeyboardFromCatalog();
    TestBed.tick(); // the effect logs the change and schedules its autosave
    buttonIn(el, 'Logging effect').click();
    TestBed.tick(); // @if removes CartLogger: its effect is destroyed and onCleanup runs
    vi.advanceTimersByTime(AUTOSAVE_DELAY_MS);

    expect(messages('effect')).toEqual([
      'Cart changed: 1 item, total $130.38',
      'CartLogger destroyed by @if, so Angular destroyed its effect too.',
      'onCleanup(): pending autosave cancelled',
    ]);
  });

  it('moves focus to the cart heading when the Remove button it was on disappears', async () => {
    addKeyboardFromCatalog();
    await fixture.whenStable();

    const remove = buttonIn(cartPanel(), 'Remove');
    remove.focus();
    remove.click();
    await fixture.whenStable();

    expect(cartPanel().querySelector('li')).toBeNull();
    expect(document.activeElement?.tagName).toBe('H3');
    expect(document.activeElement?.textContent).toContain('Your cart');
  });

  it('shows the linkedSignal resetting the shipping method when the destination changes', async () => {
    cartPanel().querySelector<HTMLInputElement>('input[type="radio"][value="express"]')!.click();
    await fixture.whenStable();

    const destination = cartPanel().querySelector<HTMLSelectElement>('select')!;
    destination.value = 'worldwide';
    destination.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(cartPanel().querySelector<HTMLInputElement>('input[type="radio"]:checked')?.value).toBe('economy');
    expect(cartPanel().textContent).toContain(
      "Express isn't offered for Rest of the world, so the linkedSignal reset the method to Economy.",
    );
  });

  it('shows the payload emitted by the spotlight card output', async () => {
    const spotlight = el.querySelector<HTMLElement>('#component-api')!;
    buttonIn(spotlight, 'to cart: Mechanical keyboard').click();
    await fixture.whenStable();

    expect(spotlight.textContent).toContain('{"product":"Mechanical keyboard","quantity":1}');
  });
});
