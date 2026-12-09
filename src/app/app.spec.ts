import { PlatformLocation } from '@angular/common';
import { MOCK_PLATFORM_LOCATION_CONFIG, MockPlatformLocation } from '@angular/common/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { NAV_ITEMS } from './core/layout/nav-items';

/**
 * Component test for the application shell.
 *
 * Tests run in Vitest (jsdom) through `ng test`. TestBed is zoneless here because zone.js is not
 * installed, so `await fixture.whenStable()` is how a test waits for rendering.
 */
describe('App shell', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [App],
      // The shell uses routerLink/router-outlet, so the router must be provided (no routes needed).
      providers: [provideRouter([])],
    });
  });

  it('renders the landmarks: skip link, primary navigation, main and footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('a[href="#main-content"]')?.textContent).toContain('Skip to main content');
    expect(el.querySelector('nav[aria-label="Primary"]')).not.toBeNull();
    expect(el.querySelector('main#main-content')).not.toBeNull();
    expect(el.querySelector('footer')?.textContent).toContain('Running Angular');
  });

  it('lists every lab in the navigation', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const links = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLAnchorElement>('nav[aria-label="Primary"] a'),
    );

    expect(links.length).toBe(NAV_ITEMS.length);
    NAV_ITEMS.forEach((item, index) => {
      expect(links[index].textContent).toContain(item.label);
      expect(links[index].getAttribute('href')).toBe(item.path);
    });
  });

  it('moves focus to <main> when the skip link is activated', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    el.querySelector<HTMLAnchorElement>('a[href="#main-content"]')?.click();

    expect(document.activeElement?.id).toBe('main-content');
  });

  it('keeps the base href in the skip link, so it works when the app is served from a sub-path', async () => {
    // GitHub Pages serves a project site from /<repo>/; the build sets <base href="/<repo>/">.
    TestBed.configureTestingModule({
      providers: [
        { provide: PlatformLocation, useClass: MockPlatformLocation },
        {
          provide: MOCK_PLATFORM_LOCATION_CONFIG,
          useValue: { startUrl: 'http://localhost/angular-refresher/signals', appBaseHref: '/angular-refresher/' },
        },
      ],
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const skipLink = (fixture.nativeElement as HTMLElement).querySelector('a[href$="#main-content"]');

    expect(skipLink?.getAttribute('href')).toBe('/angular-refresher/signals#main-content');
  });

  it('toggles the mobile menu and exposes the state with aria-expanded', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const button = el.querySelector<HTMLButtonElement>('button[aria-controls="primary-nav"]');

    expect(button?.getAttribute('aria-expanded')).toBe('false');
    button?.click();
    await fixture.whenStable();
    expect(button?.getAttribute('aria-expanded')).toBe('true');
  });

  it('closes the mobile menu on Escape and returns focus to the Menu button', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const button = el.querySelector<HTMLButtonElement>('button[aria-controls="primary-nav"]')!;
    button.click();
    await fixture.whenStable();

    const link = el.querySelector<HTMLAnchorElement>('nav[aria-label="Primary"] a')!;
    link.focus();
    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('ignores Escape while the menu is closed, so focus stays where it is', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    // The brand link: the first link in the header, visible at every screen size.
    const brand = el.querySelector<HTMLAnchorElement>('app-side-nav a')!;

    brand.focus();
    brand.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(document.activeElement).toBe(brand);
  });

  it('closes the mobile menu when a navigation link is clicked', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const button = el.querySelector<HTMLButtonElement>('button[aria-controls="primary-nav"]')!;
    button.click();
    await fixture.whenStable();

    // The first link goes to '/', the only URL the empty test route config can match.
    el.querySelector<HTMLAnchorElement>('nav[aria-label="Primary"] a')!.click();
    await fixture.whenStable();

    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
});
