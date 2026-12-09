import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EqualityDemo, sameRange } from './equality-demo';

describe('EqualityDemo', () => {
  let fixture: ComponentFixture<EqualityDemo>;
  let el: HTMLElement;

  /** "Dependent ran" column, one entry per signal: [byReference, byValue]. */
  const runs = () =>
    Array.from(el.querySelectorAll('tbody tr')).map((row) => row.querySelector('td:last-child')?.textContent?.trim());
  const click = async (label: string) => {
    Array.from(el.querySelectorAll('button'))
      .find((button) => button.textContent?.includes(label))
      ?.click();
    await fixture.whenStable();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(EqualityDemo);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('compares ranges by their numbers', () => {
    expect(sameRange({ min: 1, max: 2 }, { min: 1, max: 2 })).toBe(true);
    expect(sameRange({ min: 1, max: 2 }, { min: 1, max: 3 })).toBe(false);
  });

  it('ignores a new object with equal numbers only when a custom equal is given', async () => {
    expect(runs()).toEqual(['1×', '1×']);

    await click('same numbers');

    expect(runs()).toEqual(['2×', '1×']);
  });

  it('makes the horizontally scrollable table wrapper keyboard-focusable and named by the caption', () => {
    const region = el.querySelector('[role="region"]');
    const captionId = region?.getAttribute('aria-labelledby') ?? '';

    expect(region?.getAttribute('tabindex')).toBe('0');
    expect(el.querySelector(`[id="${captionId}"]`)?.tagName).toBe('CAPTION');
  });

  it('treats different numbers as a change for both signals', async () => {
    await click('different numbers');

    expect(runs()).toEqual(['2×', '2×']);
    expect(el.querySelector('tbody')?.textContent).toContain('$20 to $80');
  });
});
