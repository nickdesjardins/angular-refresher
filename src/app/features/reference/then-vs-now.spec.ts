import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ThenVsNow } from './then-vs-now';
import { CHEAT_SHEET_ROWS } from './then-vs-now.data';

/** Heading levels in document order, e.g. [1, 2, 3, 3, 2]. */
function headingLevels(root: HTMLElement): number[] {
  return Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6'), (h) => Number(h.tagName[1]));
}

describe('ThenVsNow page', () => {
  let el: HTMLElement;

  beforeEach(async () => {
    // The page links to the labs with routerLink, which needs the router.
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ThenVsNow);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('has one h1 and never skips a heading level', () => {
    const levels = headingLevels(el);
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    levels.forEach((level, i) => {
      if (i > 0) {
        expect(level).toBeLessThanOrEqual(levels[i - 1] + 1);
      }
    });
  });

  it('shows the whole cheat sheet and the six comparisons', () => {
    expect(el.querySelectorAll('tbody th[scope="row"]').length).toBe(CHEAT_SHEET_ROWS.length);
    expect(el.querySelectorAll('app-then-now')).toHaveLength(6);
  });

  it('fills every code sample', () => {
    const samples = Array.from(el.querySelectorAll('app-code-block pre'), (pre) => pre.textContent?.trim());
    // Two per comparison, plus the migration commands.
    expect(samples).toHaveLength(13);
    expect(samples.every((text) => !!text)).toBe(true);
  });
});
