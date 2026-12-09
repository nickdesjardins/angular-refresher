import { TestBed } from '@angular/core/testing';
import { ActivityLog } from '../../core/activity-log/activity-log';
import { CartStore, MAX_QUANTITY } from './cart-store';
import { Product, PRODUCTS } from './catalog-data';

function product(id: string): Product {
  const found = PRODUCTS.find((candidate) => candidate.id === id);
  if (!found) {
    throw new Error(`Unknown product ${id}`);
  }
  return found;
}

const keyboard = product('mech-keyboard'); // $129.00
const lamp = product('desk-lamp'); // $49.00

/**
 * A signal store is plain TypeScript: call methods, then read signals. No subscriptions, no
 * async/await, no change detection needed. computed() values are read synchronously and are
 * always up to date.
 */
describe('CartStore', () => {
  let cart: CartStore;

  beforeEach(() => {
    // `@Service({ autoProvided: false })`: the test lists it, exactly like SignalsLab does.
    TestBed.configureTestingModule({ providers: [CartStore] });
    cart = TestBed.inject(CartStore);
  });

  it('computes item count, subtotal, discount, tax, shipping and total', () => {
    cart.add(keyboard); // 12900
    cart.add(lamp, 2); // 9800

    expect(cart.itemCount()).toBe(3);
    expect(cart.subtotal()).toBe(22700);
    expect(cart.discount()).toBe(2270); // 10% from $100
    expect(cart.tax()).toBe(1634); // 8% of 20430, rounded
    expect(cart.shippingCost()).toBe(499); // domestic Standard
    expect(cart.total()).toBe(22700 - 2270 + 1634 + 499);
  });

  it('gives no discount below $100 and charges no shipping for an empty cart', () => {
    expect(cart.total()).toBe(0);
    expect(cart.shippingCost()).toBe(0);

    cart.add(lamp);
    expect(cart.discount()).toBe(0);
    expect(cart.total()).toBe(4900 + 392 + 499);
  });

  it('updates immutably: a new array, a new object for the changed line, untouched lines shared', () => {
    cart.add(keyboard);
    cart.add(lamp);
    const before = cart.lines();

    cart.setQuantity(keyboard.id, 3);
    const after = cart.lines();

    expect(after).not.toBe(before);
    expect(after[0]).not.toBe(before[0]);
    expect(after[0].quantity).toBe(3);
    expect(after[1]).toBe(before[1]);
    // The old snapshot was not mutated.
    expect(before[0].quantity).toBe(1);
  });

  it('keeps the same array when a write would change nothing', () => {
    cart.add(keyboard, 2);
    const before = cart.lines();

    cart.setQuantity(keyboard.id, 2);

    expect(cart.lines()).toBe(before);
  });

  it('merges repeated adds, caps quantities, and removes a line set to 0', () => {
    cart.add(keyboard, 2);
    cart.add(keyboard, 3);
    expect(cart.lines()).toEqual([{ product: keyboard, quantity: 5 }]);

    cart.setQuantity(keyboard.id, 500);
    expect(cart.quantities().get(keyboard.id)).toBe(MAX_QUANTITY);

    cart.setQuantity(keyboard.id, 0);
    expect(cart.isEmpty()).toBe(true);
  });

  it('adds only what fits under the cap, and does not write at all once the cap is reached', () => {
    const log = TestBed.inject(ActivityLog);
    cart.add(keyboard, 95);
    cart.add(keyboard, 10);
    expect(cart.quantities().get(keyboard.id)).toBe(MAX_QUANTITY);
    expect(log.entries().at(-1)?.message).toBe('lines.update(): added 4 × Mechanical keyboard');

    const before = cart.lines();
    cart.add(keyboard, 10);

    // Same array reference: no notification, so no computed or effect re-runs for a non-change.
    expect(cart.lines()).toBe(before);
    expect(log.entries().at(-1)?.level).toBe('warn');
  });

  it('ignores quantities that are not finite numbers', () => {
    cart.add(keyboard, Number.NaN);
    expect(cart.isEmpty()).toBe(true);

    cart.add(keyboard, 2);
    cart.setQuantity(keyboard.id, Number.NaN);
    expect(cart.subtotal()).toBe(2 * keyboard.priceCents);
  });

  it('removes a single line and clears everything', () => {
    cart.add(keyboard);
    cart.add(lamp);

    cart.remove(keyboard.id);
    expect(cart.lines().map((line) => line.product.id)).toEqual([lamp.id]);

    cart.clear();
    expect(cart.lines()).toEqual([]);
  });

  it('linkedSignal: keeps a shipping choice the new destination offers, re-priced', () => {
    expect(cart.shippingChoice()).toMatchObject({ reason: 'default', option: { id: 'standard' } });

    cart.chooseShipping('express');
    expect(cart.shippingChoice()).toMatchObject({ reason: 'picked', option: { id: 'express' } });

    cart.setDestination('europe');
    expect(cart.shippingChoice()).toMatchObject({
      reason: 'kept',
      option: { id: 'express', priceCents: 3499 },
    });
  });

  it('linkedSignal: resets a choice the new destination does not offer, and stays writable', () => {
    cart.chooseShipping('express');
    cart.setDestination('worldwide');

    const choice = cart.shippingChoice();
    expect(choice.reason).toBe('reset');
    expect(choice.option.id).toBe('economy');
    if (choice.reason === 'reset') {
      expect(choice.replaced.id).toBe('express');
    }

    // Still writable after a reset.
    cart.chooseShipping('standard');
    expect(cart.shipping().id).toBe('standard');
  });

  it('linkedSignal is lazy: with no earlier read there is no previous value to keep', () => {
    // Nothing reads the shipping choice before the destination changes (in the app, the
    // template always has). The computation's first run sees no `previous`: worldwide default.
    cart.setDestination('worldwide');

    expect(cart.shippingChoice()).toMatchObject({ reason: 'default', option: { id: 'economy' } });
  });

  it('logs every write with the "signals" source', () => {
    const log = TestBed.inject(ActivityLog);

    cart.add(keyboard, 2);
    cart.shipping(); // read it once, as the template does
    cart.setDestination('worldwide');

    expect(log.entries().map((entry) => [entry.source, entry.message])).toEqual([
      ['signals', 'lines.update(): added 2 × Mechanical keyboard'],
      [
        'signals',
        "destination.set('worldwide'): linkedSignal kept Standard (now $29.99) for Rest of the world",
      ],
    ]);
  });
});

describe('CartStore provider scope', () => {
  it('is not auto-provided: injecting it without a providers entry fails', () => {
    expect(() => TestBed.inject(CartStore)).toThrow();
  });
});
