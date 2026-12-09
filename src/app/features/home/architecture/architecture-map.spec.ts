import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../../app.routes';
import { HOME_TOC } from '../home-sections';
import { ArchitectureMap } from './architecture-map';
import { ARCHITECTURE_TOPICS } from './architecture-topics';

describe('ArchitectureMap', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ArchitectureMap);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const buttons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]'));
    const pressed = () => buttons().filter((button) => button.getAttribute('aria-pressed') === 'true');
    const panelHeading = () => el.querySelector('h3')?.textContent?.trim();
    return { fixture, el, buttons, pressed, panelHeading };
  }

  it('renders one toggle button per topic, with Bootstrapping selected initially', async () => {
    const { buttons, pressed, panelHeading } = await setup();

    expect(buttons().length).toBe(ARCHITECTURE_TOPICS.length);
    expect(pressed().length).toBe(1);
    expect(pressed()[0].textContent).toContain('Bootstrapping');
    expect(panelHeading()).toBe('Bootstrapping');
  });

  it('selects a topic: aria-pressed moves and the detail panel follows', async () => {
    const { fixture, el, buttons, pressed, panelHeading } = await setup();
    const routing = buttons().find((button) => button.textContent?.includes('Routing'));

    routing?.click();
    await fixture.whenStable();

    expect(pressed()).toEqual([routing]);
    expect(panelHeading()).toBe('Routing');
    const links = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(links).toContain('/routing');
    expect(el.textContent).toContain('src/app/app.routes.ts');
  });

  it('points every button at the panel with aria-controls', async () => {
    const { el, buttons } = await setup();
    const panelIds = new Set(buttons().map((button) => button.getAttribute('aria-controls')));

    expect(panelIds.size).toBe(1);
    const [panelId] = panelIds;
    expect(panelId && el.querySelector(`#${panelId}`)?.querySelector('h3')).toBeTruthy();
  });

  it('links in-page topics to anchors on the overview', async () => {
    const { fixture, el, buttons } = await setup();

    buttons()
      .find((button) => button.textContent?.includes('Tooling'))
      ?.click();
    await fixture.whenStable();

    const hrefs = Array.from(el.querySelectorAll('a')).map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/#testing-and-tooling');
    expect(hrefs).toContain('/then-vs-now');
  });

  it('only links to real routes and to sections that exist on the overview (no dead links)', () => {
    // The wildcard route matches anything, so it does not count as a real destination.
    const routePaths = new Set(routes.filter((route) => route.path !== '**').map((route) => `/${route.path}`));
    const sectionIds = new Set(HOME_TOC.map((section) => section.id));

    for (const topic of ARCHITECTURE_TOPICS) {
      for (const link of topic.links) {
        expect(routePaths.has(link.path), `${topic.id}: ${link.path}`).toBe(true);
        if (link.fragment !== undefined) {
          expect(link.path, `${topic.id}: fragment links point at the overview`).toBe('/');
          expect(sectionIds.has(link.fragment), `${topic.id}: #${link.fragment}`).toBe(true);
        }
      }
    }
  });
});
