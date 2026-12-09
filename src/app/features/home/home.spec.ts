import { ViewportScroller } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { routes } from '../../app.routes';
import { Home } from './home';
import { HOME_TOC } from './home-sections';

/**
 * Page-level checks: the outline and the accessibility wiring that axe would complain about
 * (heading order, duplicate ids, dangling ARIA references) plus in-page navigation.
 */
describe('Home (big-picture overview)', () => {
  async function setup() {
    // The real route table: the render-mode table reads it from the Router.
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('has a single h1 and a heading outline that never skips a level', async () => {
    const { el } = await setup();
    const levels = Array.from(el.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((h) => Number(h.tagName[1]));

    expect(levels.filter((level) => level === 1).length).toBe(1);
    expect(levels[0]).toBe(1);
    levels.forEach((level, index) => {
      if (index > 0) {
        expect(level, `heading #${index} (h${level}) after h${levels[index - 1]}`).toBeLessThanOrEqual(
          levels[index - 1] + 1,
        );
      }
    });
  });

  it('links every table-of-contents entry to an existing section', async () => {
    const { el } = await setup();
    const toc = el.querySelector('nav');
    const links = Array.from(toc?.querySelectorAll('a') ?? []);

    expect(toc?.getAttribute('aria-labelledby')).toBeTruthy();
    expect(links.map((a) => a.getAttribute('href'))).toEqual(HOME_TOC.map((s) => `/#${s.id}`));
    for (const section of HOME_TOC) {
      const target = el.querySelector(`section#${section.id}`);
      expect(target, section.id).not.toBeNull();
      expect(target?.querySelector('h2')?.textContent?.trim()).toBe(section.title);
    }
  });

  it('lets the router move keyboard focus into a section after a table-of-contents link', async () => {
    const { el } = await setup();
    const section = el.querySelector<HTMLElement>('section#dependency-injection');
    // DemoSection gives linkable sections tabindex="-1": focusable from script, not a Tab stop.
    expect(section?.getAttribute('tabindex')).toBe('-1');

    // In the app, withInMemoryScrolling({ anchorScrolling: 'enabled' }) makes the router call
    // scrollToAnchor() after an in-page navigation; it scrolls, then focuses the target.
    // TestBed never starts that router scroller, so the test calls it directly (jsdom cannot scroll).
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    try {
      TestBed.inject(ViewportScroller).scrollToAnchor('dependency-injection');
      expect(document.activeElement).toBe(section);
    } finally {
      scrollTo.mockRestore();
    }
  });

  it('uses unique ids, and every ARIA reference points at an existing element', async () => {
    const { el } = await setup();
    const ids = Array.from(el.querySelectorAll('[id]')).map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);

    const references = Array.from(el.querySelectorAll('[aria-controls], [aria-labelledby], [aria-describedby]'));
    expect(references.length).toBeGreaterThan(10);
    for (const node of references) {
      for (const attribute of ['aria-controls', 'aria-labelledby', 'aria-describedby']) {
        for (const id of node.getAttribute(attribute)?.split(/\s+/).filter(Boolean) ?? []) {
          expect(document.getElementById(id), `${attribute}="${id}"`).not.toBeNull();
        }
      }
    }

    // axe "aria-prohibited-attr": generic elements and paragraphs cannot carry an accessible name.
    for (const node of Array.from(el.querySelectorAll('[aria-label], [aria-labelledby]'))) {
      const tag = node.tagName.toLowerCase();
      if (['div', 'span', 'p', 'dl', 'code', 'strong', 'em', 'b', 'i'].includes(tag)) {
        expect(node.getAttribute('role'), `<${tag}> needs a role before it can be named`).toBeTruthy();
      }
    }
  });

  it('gives every button an explicit type and every scrollable region a name', async () => {
    const { el } = await setup();

    for (const button of Array.from(el.querySelectorAll('button'))) {
      expect(button.getAttribute('type'), button.textContent ?? '').toBe('button');
    }
    for (const region of Array.from(el.querySelectorAll('[role="region"]'))) {
      expect(region.getAttribute('tabindex')).toBe('0');
      expect(region.getAttribute('aria-labelledby')).toBeTruthy();
    }
  });

  it('renders the route → render mode table from the real configuration', async () => {
    const { el } = await setup();
    const rows = Array.from(el.querySelectorAll('table tbody tr')).map((row) => row.textContent ?? '');

    expect(rows.find((row) => row.includes('/rxjs'))).toContain('Client (CSR)');
    expect(rows.find((row) => row.includes('/signals'))).toContain('Prerender (SSG)');
  });
});
