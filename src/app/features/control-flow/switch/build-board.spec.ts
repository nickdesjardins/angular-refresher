import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BuildBoard } from './build-board';
import { BuildStatusBadge } from './build-status-badge';
import { RECENT_BUILDS } from './builds';

describe('BuildStatusBadge (@switch with grouped @case and @default)', () => {
  it.each([
    ['queued', 'In progress (queued)'],
    ['running', 'In progress (running)'],
    ['passed', 'Passed'],
    ['failed', 'Stopped (failed)'],
    ['cancelled', 'Stopped (cancelled)'],
    ['skipped', 'Unknown status: skipped'],
    ['PASSED', 'Unknown status: PASSED'],
  ])('renders the right case for "%s"', async (status, expected) => {
    const fixture = TestBed.createComponent(BuildStatusBadge);
    fixture.componentRef.setInput('status', status);
    await fixture.whenStable();

    const el: HTMLElement = fixture.nativeElement;
    const badges = el.querySelectorAll('span');
    expect(badges.length).toBe(1);
    expect(badges[0].textContent?.replace(/\s+/g, ' ').trim()).toBe(expected);
  });

  it('switches case when the input changes', async () => {
    const fixture = TestBed.createComponent(BuildStatusBadge);
    const el: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('status', 'running');
    await fixture.whenStable();
    expect(el.textContent).toContain('In progress');

    fixture.componentRef.setInput('status', 'passed');
    await fixture.whenStable();
    expect(el.textContent?.trim()).toBe('Passed');
  });
});

describe('BuildBoard (@switch over a view mode)', () => {
  let fixture: ComponentFixture<BuildBoard>;
  let el: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(BuildBoard);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  const modeButton = (label: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('[role="group"] button')).find(
      (b) => b.textContent?.trim() === label,
    );

  async function choose(label: string): Promise<void> {
    const button = modeButton(label);
    expect(button, `button "${label}"`).toBeDefined();
    button?.click();
    await fixture.whenStable();
  }

  it('renders the cards template by default', () => {
    expect(el.querySelectorAll('h4').length).toBe(RECENT_BUILDS.length);
    expect(el.querySelector('table')).toBeNull();
    expect(modeButton('Cards')?.getAttribute('aria-pressed')).toBe('true');
    expect(modeButton('Table')?.getAttribute('aria-pressed')).toBe('false');
  });

  it('replaces the cards with a table, then with the compact list', async () => {
    await choose('Table');
    expect(el.querySelector('table caption')?.textContent).toContain('Recent builds');
    expect(el.querySelectorAll('tbody tr').length).toBe(RECENT_BUILDS.length);
    expect(el.querySelectorAll('h4').length).toBe(0);
    expect(modeButton('Table')?.getAttribute('aria-pressed')).toBe('true');
    expect(modeButton('Cards')?.getAttribute('aria-pressed')).toBe('false');

    await choose('Compact list');
    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelectorAll('h4').length).toBe(0);
    expect(el.querySelectorAll('ul > li').length).toBe(RECENT_BUILDS.length);
  });

  it('shows every status through the nested badge @switch, including the @default', () => {
    const badges = Array.from(el.querySelectorAll('app-build-status-badge')).map((b) =>
      b.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(badges).toEqual([
      'Passed',
      'In progress (running)',
      'Stopped (failed)',
      'In progress (queued)',
      'Stopped (cancelled)',
      'Unknown status: skipped',
    ]);
  });
});
