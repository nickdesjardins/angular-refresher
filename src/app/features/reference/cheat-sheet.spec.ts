import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CheatSheet } from './cheat-sheet';
import { filterCheatSheet } from './cheat-sheet-filter';
import { CHEAT_SHEET_ROWS } from './then-vs-now.data';

/** Component test: drives the cheat sheet through the DOM, like a user would. */
describe('CheatSheet', () => {
  const total = CHEAT_SHEET_ROWS.length;
  let fixture: ComponentFixture<CheatSheet>;
  let el: HTMLElement;

  beforeEach(async () => {
    // The table links to the labs with routerLink, which needs the router.
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    fixture = TestBed.createComponent(CheatSheet);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  const searchBox = () => el.querySelector('input[type="search"]') as HTMLInputElement;
  const status = () => el.querySelector('[role="status"]')?.textContent?.trim();
  /** Data rows have a row header; the "no results" row does not. */
  const visibleRows = () => el.querySelectorAll('tbody th[scope="row"]').length;
  const button = (name: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim().startsWith(name)) as HTMLButtonElement;

  async function type(text: string) {
    searchBox().value = text;
    searchBox().dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  it('shows every row in a captioned table at first', () => {
    expect(el.querySelector('table caption')?.textContent).toContain('Angular 22');
    expect(el.querySelectorAll('thead th[scope="col"]').length).toBe(5);
    expect(visibleRows()).toBe(total);
    expect(status()).toBe(`Showing all ${total} rows.`);
    expect(button('All areas').getAttribute('aria-pressed')).toBe('true');
  });

  it('filters by text and announces the count', async () => {
    await type('canMatch');
    const expected = filterCheatSheet(CHEAT_SHEET_ROWS, { query: 'canMatch', area: 'all' }).length;
    expect(expected).toBeGreaterThan(0);
    expect(visibleRows()).toBe(expected);
    expect(status()).toBe(`Showing ${expected} of ${total} rows matching “canMatch”.`);
  });

  it('finds rows for the example in the search hint', async () => {
    await type('guard deprecated');
    expect(visibleRows()).toBeGreaterThan(0);
  });

  it('filters by area with toggle buttons, and a second press shows all areas again', async () => {
    const routing = button('Routing');
    expect(routing.getAttribute('aria-pressed')).toBe('false');

    routing.click();
    await fixture.whenStable();
    const routingRows = CHEAT_SHEET_ROWS.filter((row) => row.area === 'Routing').length;
    expect(routing.getAttribute('aria-pressed')).toBe('true');
    expect(button('All areas').getAttribute('aria-pressed')).toBe('false');
    expect(visibleRows()).toBe(routingRows);
    expect(status()).toBe(`Showing ${routingRows} of ${total} rows in Routing.`);

    routing.click();
    await fixture.whenStable();
    expect(visibleRows()).toBe(total);
  });

  it('combines both filters and shows an empty-table message', async () => {
    button('Styling').click();
    await type('httpResource');
    expect(visibleRows()).toBe(0);
    expect(el.querySelector('tbody td[colspan="5"]')?.textContent).toContain('No rows match');
    expect(status()).toContain('No rows matching “httpResource” in Styling.');
  });

  it('updates the per-area counts as you type', async () => {
    await type('httpResource');
    const httpCount = filterCheatSheet(CHEAT_SHEET_ROWS, { query: 'httpResource', area: 'HTTP' }).length;
    expect(httpCount).toBeGreaterThan(0);
    expect(button('HTTP').textContent).toContain(`${httpCount} rows`);
  });

  it('clears both filters and returns focus to the search box', async () => {
    button('Forms').click();
    await type('signal');

    button('Clear filters').click();
    await fixture.whenStable();

    expect(searchBox().value).toBe('');
    expect(visibleRows()).toBe(total);
    expect(button('All areas').getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(searchBox());
  });
});
