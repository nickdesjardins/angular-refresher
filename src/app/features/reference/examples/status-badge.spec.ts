import { TestBed } from '@angular/core/testing';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('renders the label with the colour of its tone', async () => {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('label', 'Developer preview');
    fixture.componentRef.setInput('tone', 'preview');
    await fixture.whenStable();

    const badge = (fixture.nativeElement as HTMLElement).querySelector('span');
    expect(badge?.textContent).toContain('Developer preview');
    expect(badge?.classList.contains('bg-amber-100')).toBe(true);
  });

  it('re-renders when an input changes', async () => {
    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('label', 'Stable');
    await fixture.whenStable();

    fixture.componentRef.setInput('tone', 'deprecated');
    await fixture.whenStable();

    const badge = (fixture.nativeElement as HTMLElement).querySelector('span');
    expect(badge?.classList.contains('bg-rose-100')).toBe(true);
    expect(badge?.classList.contains('bg-emerald-100')).toBe(false);
  });
});
