import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BundleBudget, ERROR_KB, WARNING_KB } from './bundle-budget';

describe('BundleBudget (@if / @else if / @else)', () => {
  let fixture: ComponentFixture<BundleBudget>;
  let el: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(BundleBudget);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  /** Moves the slider the way a user does: the value changes, then an `input` event fires. */
  async function slideTo(kb: number): Promise<void> {
    const slider = el.querySelector<HTMLInputElement>('input[type="range"]');
    expect(slider).not.toBeNull();
    if (slider) {
      slider.value = String(kb);
      slider.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
  }

  /** The text of the branch currently rendered inside the role="status" region. */
  const branch = () => el.querySelector('[role="status"]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const branchCount = () => el.querySelectorAll('[role="status"] > p').length;

  it('starts in the second branch for the initial 420 kB', () => {
    expect(branch()).toContain('Branch 2');
    expect(branch()).toContain('Within budget.');
    expect(branchCount()).toBe(1);
  });

  it.each([
    [0, 'Branch 1', 'Tiny.'],
    [150, 'Branch 1', 'Tiny.'],
    [160, 'Branch 2', 'Within budget.'],
    [WARNING_KB, 'Branch 2', 'Within budget.'],
    [WARNING_KB + 10, 'Branch 3', 'Budget warning.'],
    [ERROR_KB, 'Branch 3', 'Budget warning.'],
    [ERROR_KB + 10, 'Branch 4', 'Budget error.'],
    [1500, 'Branch 4', 'Budget error.'],
  ])('renders only the matching branch for %i kB', async (kb, label, message) => {
    await slideTo(kb);
    expect(branch()).toContain(label);
    expect(branch()).toContain(message);
    // Exactly one branch exists in the DOM: the others are not hidden, they are not there at all.
    expect(branchCount()).toBe(1);
  });

  it('updates the chain from the preset buttons', async () => {
    const preset = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('1200 kB'));
    preset?.click();
    await fixture.whenStable();
    expect(branch()).toContain('Budget error.');
    expect(el.querySelector('input[type="range"]')?.getAttribute('aria-valuetext')).toBe('1200 kB');
  });

  it('"@if (...; as overBy)" shows the excess, and its @else when the value is 0 (falsy)', async () => {
    expect(el.textContent).toContain('Not over the warning budget');

    await slideTo(760);
    expect(el.textContent).toContain('260 kB over the warning budget.');
    expect(el.textContent).not.toContain('Not over the warning budget');

    await slideTo(WARNING_KB);
    expect(el.textContent).toContain('Not over the warning budget');
  });
});
