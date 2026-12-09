import { TestBed } from '@angular/core/testing';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { describeChanges, GraphChanges, ReactiveGraphDemo } from './reactive-graph-demo';

describe('ReactiveGraphDemo', () => {
  async function setup() {
    const fixture = TestBed.createComponent(ReactiveGraphDemo);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    /** Clicks the button whose text (including screen-reader text) contains `label`, then waits. */
    const press = async (label: string) => {
      const button = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes(label));
      expect(button, `button "${label}"`).toBeDefined();
      button?.click();
      // The click renders, then an afterNextRender snapshot updates the highlights (a second render).
      await fixture.whenStable();
    };
    /** The value line of a graph node, found by its name. */
    const nodeValue = (name: string) => {
      const node = Array.from(el.querySelectorAll('app-graph-node')).find((n) =>
        n.querySelector('p')?.textContent?.trim().startsWith(name),
      );
      return node?.querySelectorAll('p')[1]?.textContent?.trim();
    };
    /** The detail line of a graph node (for total: how many times the computed ran). */
    const nodeDetail = (name: string) => {
      const node = Array.from(el.querySelectorAll('app-graph-node')).find((n) =>
        n.querySelector('p')?.textContent?.trim().startsWith(name),
      );
      return node?.querySelectorAll('p')[2]?.textContent?.trim();
    };
    const status = () => el.querySelector('[role="status"]')?.textContent?.trim() ?? '';
    const effectLog = () =>
      TestBed.inject(ActivityLog)
        .entries()
        .filter((entry) => entry.source === 'effect')
        .map((entry) => entry.message);

    return { el, press, nodeValue, nodeDetail, status, effectLog };
  }

  it('derives the total from price × quantity and updates it when an input changes', async () => {
    const { press, nodeValue } = await setup();
    expect(nodeValue('total')).toBe('$24');

    await press('Increase price');
    expect(nodeValue('total')).toBe('$26');

    await press('Increase quantity');
    expect(nodeValue('total')).toBe('$39');
    expect(nodeValue('template')).toBe('3 × coffee beans = $39');
  });

  it('runs the effect when total changes and logs to the ActivityLog with source "effect"', async () => {
    const { press, nodeValue, effectLog } = await setup();
    expect(nodeValue('effect')).toBe('ran 1×'); // the initial run remembers the value, logs nothing
    expect(effectLog()).toEqual([]);

    await press('Increase price');

    expect(nodeValue('effect')).toBe('ran 2×');
    expect(effectLog()).toEqual(['Price × quantity demo: total changed from $24 to $26']);
  });

  it('swap: total is recomputed to the same value, so the effect does not run', async () => {
    const { press, nodeValue, status, effectLog } = await setup();

    await press('Swap price and quantity');

    expect(nodeValue('price')).toBe('$2');
    expect(nodeValue('quantity')).toBe('12');
    expect(nodeValue('total')).toBe('$24');
    expect(nodeValue('effect')).toBe('ran 1×');
    expect(effectLog()).toEqual([]);
    expect(status()).toContain('total recomputed but is still $24');
    expect(status()).toContain('the effect did not run');
  });

  it('writing an equal value notifies nobody', async () => {
    const { press, nodeValue, nodeDetail, status, effectLog } = await setup();

    await press('Set quantity to 2 again');

    expect(status()).toContain('no signal changed value');
    // The key check: the equal write did not make total recompute.
    expect(nodeDetail('total')).toBe('price × quantity · recomputed 1×');
    expect(nodeValue('effect')).toBe('ran 1×');
    expect(effectLog()).toEqual([]);
  });

  it('renaming the product re-renders the template without recomputing total', async () => {
    const { press, nodeValue, nodeDetail, status } = await setup();
    expect(nodeDetail('total')).toBe('price × quantity · recomputed 1×');

    await press('Rename the product');

    expect(nodeValue('template')).toBe('2 × green tea = $24');
    expect(nodeDetail('total')).toBe('price × quantity · recomputed 1×');
    expect(status()).toContain('total was not recomputed');
    expect(status()).toContain('the effect did not run');
  });

  it('recomputes total once per action, even when both of its inputs change', async () => {
    const { press, nodeDetail } = await setup();

    await press('Swap price and quantity');

    expect(nodeDetail('total')).toBe('price × quantity · recomputed 2×');
  });

  it('highlights exactly the nodes that changed or re-ran', async () => {
    const { el, press } = await setup();
    const badges = () =>
      Array.from(el.querySelectorAll('app-graph-node')).map((node) =>
        node.querySelectorAll('span.rounded-full')[0]?.textContent?.trim(),
      );
    expect(badges()).toEqual([undefined, undefined, undefined, undefined, undefined, undefined]);

    await press('Rename the product');

    // price, quantity, product, total, template, effect
    expect(badges()).toEqual([
      'unchanged',
      'unchanged',
      'changed',
      'not recomputed',
      'DOM updated',
      'did not run',
    ]);
  });
});

describe('describeChanges()', () => {
  const base: GraphChanges = {
    label: 'Price +1',
    price: true,
    quantity: false,
    product: false,
    totalRecomputed: true,
    totalChanged: true,
    effectRan: true,
    templateUpdated: true,
    total: 26,
  };

  it('explains a full propagation', () => {
    expect(describeChanges(base)).toBe(
      'Price +1: price changed → total recomputed to $26 → the effect ran and logged it → the template updated its text.',
    );
  });

  it('has a hint before the first action', () => {
    expect(describeChanges(null)).toContain('No action yet');
  });
});
