import { TestBed } from '@angular/core/testing';
import { ActivityLog } from './activity-log';
import { ActivityLogPanel } from './activity-log-panel';

describe('ActivityLogPanel', () => {
  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(ActivityLogPanel);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const messages = () => Array.from(el.querySelectorAll('li')).map((li) => li.textContent ?? '');
    return { fixture, el, messages, log: TestBed.inject(ActivityLog) };
  }

  it('shows the empty text, then the newest entry first, re-rendering when the log changes', async () => {
    const { fixture, messages, log } = await render({ emptyText: 'Nothing yet.' });
    expect(messages()).toEqual(['Nothing yet.']);

    log.add('signals', 'first');
    log.add('http', 'second', 'error');
    await fixture.whenStable();

    expect(messages()).toHaveLength(2);
    expect(messages()[0]).toContain('second');
    expect(messages()[1]).toContain('first');
  });

  it('only shows its sources, and Clear removes only those', async () => {
    const { fixture, el, messages, log } = await render({ sources: ['http'] });
    log.add('http', 'GET /api/features');
    log.add('router', 'NavigationEnd');
    await fixture.whenStable();
    expect(messages()).toEqual([expect.stringContaining('GET /api/features')]);

    el.querySelector('button')!.click();
    await fixture.whenStable();

    expect(log.entries().map((entry) => entry.source)).toEqual(['router']);
  });

  it('is a polite live region (role="log") by default, focusable so keyboard users can scroll it', async () => {
    const { el } = await render({ heading: 'HTTP log' });
    const region = el.querySelector('[role="log"]')!;

    expect(region.getAttribute('aria-relevant')).toBe('additions');
    expect(region.getAttribute('tabindex')).toBe('0');
    expect(document.getElementById(region.getAttribute('aria-labelledby')!)?.textContent).toBe('HTTP log');
  });

  it('with [live]="false" is a named group instead, so a second panel is not announced twice', async () => {
    const { el } = await render({ heading: 'Same log', live: false });

    expect(el.querySelector('[role="log"]')).toBeNull();
    const group = el.querySelector('[role="group"]')!;
    expect(group.hasAttribute('aria-relevant')).toBe(false);
    expect(group.getAttribute('aria-labelledby')).toBeTruthy();
  });
});
