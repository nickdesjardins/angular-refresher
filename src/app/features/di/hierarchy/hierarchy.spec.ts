import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { RootCounter, ScopedCounter } from '../injection/counters';
import { CounterPanel } from './counter-panel';
import { CounterPlayground } from './counter-playground';
import { EnvironmentInjectorDemo } from './environment-injector-demo';
import { NearestCounter } from './nearest-counter';

function buttonByText(root: Element, text: string): HTMLButtonElement {
  const button = Array.from(root.querySelectorAll('button')).find((candidate) =>
    candidate.textContent?.includes(text),
  );
  if (!button) {
    throw new Error(`No button containing "${text}"`);
  }
  return button;
}

/** The number shown next to "RootCounter" or "ScopedCounter" inside one panel. */
function shownCount(panel: Element, kind: 'RootCounter' | 'ScopedCounter'): string {
  const row = Array.from(panel.querySelectorAll('dl > div')).find((candidate) =>
    candidate.querySelector('dt')?.textContent?.includes(kind),
  );
  return row?.querySelector('dd span')?.textContent?.trim() ?? '';
}

function logMessages(): string[] {
  return TestBed.inject(ActivityLog)
    .entries()
    .map((entry) => entry.message);
}

describe('Hierarchical injection (CounterPlayground)', () => {
  async function setup() {
    const fixture = TestBed.createComponent(CounterPlayground);
    await fixture.whenStable();
    const panels = () => fixture.debugElement.queryAll(By.directive(CounterPanel));
    return { fixture, panels };
  }

  it('shares one root @Service() instance between components', async () => {
    const { fixture, panels } = await setup();
    const [a, b] = panels();

    const rootA = a.injector.get(RootCounter);
    expect(rootA).toBe(b.injector.get(RootCounter));
    expect(rootA).toBe(TestBed.inject(RootCounter));

    buttonByText(a.nativeElement, '+1 to RootCounter from panel A').click();
    await fixture.whenStable();

    expect(shownCount(a.nativeElement, 'RootCounter')).toBe('1');
    expect(shownCount(b.nativeElement, 'RootCounter')).toBe('1');
  });

  it('gives each panel its own ScopedCounter, isolated from the others', async () => {
    const { fixture, panels } = await setup();
    const [a, b] = panels();

    const scopedA = a.injector.get(ScopedCounter);
    const scopedB = b.injector.get(ScopedCounter);
    expect(scopedA).not.toBe(scopedB);
    expect([scopedA.id, scopedB.id]).toEqual([1, 2]);

    buttonByText(a.nativeElement, '+1 to ScopedCounter from panel A').click();
    await fixture.whenStable();

    expect(shownCount(a.nativeElement, 'ScopedCounter')).toBe('1');
    expect(shownCount(b.nativeElement, 'ScopedCounter')).toBe('0');
  });

  it("lets a nested child share its parent panel's instance", async () => {
    const { fixture, panels } = await setup();
    const [a] = panels();
    const nested = a.query(By.directive(NearestCounter));

    expect(nested.injector.get(ScopedCounter)).toBe(a.injector.get(ScopedCounter));
    expect(nested.nativeElement.textContent).toContain('ScopedCounter #1');

    // Incrementing from the child changes the count the parent panel shows.
    buttonByText(nested.nativeElement, '+1').click();
    await fixture.whenStable();
    expect(shownCount(a.nativeElement, 'ScopedCounter')).toBe('1');
  });

  it('resolves the root counter for a child outside every panel', async () => {
    const { fixture } = await setup();
    const outside = fixture.debugElement
      .queryAll(By.directive(NearestCounter))
      .find((child) => child.nativeElement.textContent.includes('Outside every panel'));

    expect(outside?.nativeElement.textContent).toContain('RootCounter #1');
  });

  it('creates a new ScopedCounter per added panel and destroys it with the panel', async () => {
    const { fixture, panels } = await setup();
    const el: HTMLElement = fixture.nativeElement;

    buttonByText(el, 'Add a panel').click();
    await fixture.whenStable();
    expect(panels().length).toBe(3);
    expect(panels()[2].injector.get(ScopedCounter).id).toBe(3);
    expect(el.querySelector('[role="status"]')?.textContent).toContain('Added panel C');

    buttonByText(el, 'Remove the last panel').click();
    await fixture.whenStable();
    expect(panels().length).toBe(2);
    expect(logMessages()).toContain('ScopedCounter #3 destroyed together with its panel');
  });
});

describe('EnvironmentInjectorDemo', () => {
  it('creates a child environment injector, runs its initializer and destroys it again', async () => {
    const fixture = TestBed.createComponent(EnvironmentInjectorDemo);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const status = () => el.querySelector('[role="status"]')?.textContent ?? '';

    buttonByText(el, 'Create a feature injector').click();
    await fixture.whenStable();

    expect(status()).toContain('Feature injector #1');
    expect(status()).toContain('FeatureSession #1');
    expect(status()).toContain('the same instance the rest of the page uses');
    expect(logMessages()).toContain('Environment initializer ran while creating Feature injector #1');

    buttonByText(el, 'Destroy it').click();
    await fixture.whenStable();

    expect(status()).toContain('Feature injector #1 was destroyed');
    expect(logMessages()).toContain('FeatureSession #1 destroyed together with its injector');

    buttonByText(el, 'Create a feature injector').click();
    await fixture.whenStable();
    expect(status()).toContain('FeatureSession #2');
  });
});
