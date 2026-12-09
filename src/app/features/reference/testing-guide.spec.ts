import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TestingGuide } from './testing-guide';
import { SPEC_FILE_INDEX, TESTING_PATTERNS, ZONELESS_TOOLS } from './testing-guide.data';

describe('TestingGuide page', () => {
  let el: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(TestingGuide);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('never skips a heading level', () => {
    const levels = Array.from(el.querySelectorAll('h1, h2, h3, h4, h5, h6'), (h) => Number(h.tagName[1]));
    expect(levels[0]).toBe(1);
    levels.forEach((level, i) => {
      if (i > 0) {
        expect(level).toBeLessThanOrEqual(levels[i - 1] + 1);
      }
    });
  });

  it('renders every pattern as a linkable h3 with its code', () => {
    for (const pattern of TESTING_PATTERNS) {
      const card = el.querySelector(`#pattern-${pattern.id}`);
      expect(card?.querySelector('h3')?.textContent, pattern.id).toContain(pattern.title);
      // Patterns with an older Angular equivalent show both tests side by side.
      expect(card?.querySelectorAll('app-code-block').length, pattern.id).toBe(pattern.before ? 2 : 1);
    }
  });

  it('maps every zone-era tool in the table', () => {
    expect(el.querySelectorAll('#zoneless tbody tr')).toHaveLength(ZONELESS_TOOLS.length);
  });

  it('lists every spec file, including those the patterns come from', () => {
    const listed = Array.from(el.querySelectorAll('#spec-files li code'), (code) => code.textContent?.trim());
    expect(listed).toEqual(SPEC_FILE_INDEX.map((entry) => entry.path));

    for (const pattern of TESTING_PATTERNS) {
      expect(listed, pattern.id).toContain(pattern.specPath);
    }
  });
});
