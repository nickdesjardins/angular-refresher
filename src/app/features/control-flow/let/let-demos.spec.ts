import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OrderSummary } from './order-summary';
import { UnreadCounter } from './unread-counter';

const text = (node: Element | null | undefined) => node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

function clickButton(el: HTMLElement, label: string): void {
  const button = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === label);
  expect(button, `button "${label}"`).toBeDefined();
  button?.click();
}

describe('OrderSummary (@let for derived template values)', () => {
  let fixture: ComponentFixture<OrderSummary>;
  let el: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(OrderSummary);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  /** [subtotal, shipping, total] as displayed in the <dl>. */
  const totals = () => Array.from(el.querySelectorAll('dd')).map((dd) => text(dd));
  const status = () => text(el.querySelector('[role="status"]'));

  async function typeQty(value: string): Promise<void> {
    const input = el.querySelector<HTMLInputElement>('input[type="number"]');
    expect(input).not.toBeNull();
    if (input) {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
  }

  it('computes subtotal, shipping and total once and reuses them', () => {
    // 2 × $12.50 = $25.00, below the free-shipping threshold.
    expect(totals()).toEqual(['$25.00', '$4.95', '$29.95']);
    expect(status()).toBe('Add $25.00 more for free shipping.');
  });

  it('re-evaluates every @let when the quantity changes', async () => {
    await typeQty('4');
    expect(totals()).toEqual(['$50.00', 'Free', '$50.00']);
    expect(status()).toBe('Shipping is free from $50.00.');
  });

  it('re-evaluates every @let when the product changes', async () => {
    const select = el.querySelector('select');
    expect(select).not.toBeNull();
    if (select) {
      select.value = 'hoodie';
      select.dispatchEvent(new Event('change'));
    }
    await fixture.whenStable();
    expect(totals()).toEqual(['$98.00', 'Free', '$98.00']);
  });

  it('ignores quantities outside 1-20 instead of fighting the user', async () => {
    for (const invalid of ['0', '21', '2.5', '']) {
      await typeQty(invalid);
      expect(totals()[0], `after typing "${invalid}"`).toBe('$25.00');
    }
  });

  it('explains a rejected quantity once it is committed, and clears it when the value is valid again', async () => {
    const input = el.querySelector<HTMLInputElement>('input[type="number"]');
    const errorId = input?.getAttribute('aria-describedby')?.split(' ')[1] ?? '';
    const error = () => text(el.querySelector(`[id="${errorId}"]`));

    await typeQty('25');
    // No error while typing: the field may simply be mid-edit.
    expect(input?.getAttribute('aria-invalid')).toBe('false');
    expect(error()).toBe('');

    input?.dispatchEvent(new Event('change')); // blur, Enter or a spinner click commits the value
    await fixture.whenStable();
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    expect(error()).toBe('Not a whole number from 1 to 20, so the totals still use 2.');
    expect(totals()[0]).toBe('$25.00');

    await typeQty('3');
    expect(input?.getAttribute('aria-invalid')).toBe('false');
    expect(error()).toBe('');
    expect(totals()[0]).toBe('$37.50');
  });
});

describe('UnreadCounter (@let with the async pipe)', () => {
  let fixture: ComponentFixture<UnreadCounter>;
  let el: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(UnreadCounter);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  /** [the @let card, the @if-as card]. */
  const cards = () => Array.from(el.querySelectorAll('[role="status"] > div')).map((card) => text(card));

  async function press(label: string): Promise<void> {
    clickButton(el, label);
    await fixture.whenStable();
  }

  it('unwraps the Observable for both cards', async () => {
    expect(cards()[0]).toContain('You have 2 unread messages.');
    expect(cards()[1]).toContain('You have 2 unread messages.');

    await press('Receive a message');
    expect(cards()[0]).toContain('You have 3 unread messages.');
    expect(cards()[1]).toContain('You have 3 unread messages.');
  });

  it('shows 0 with @let, while "@if (...; as count)" falls into its @else', async () => {
    await press('Mark all as read');
    expect(cards()[0]).toContain('You have 0 unread messages.');
    expect(cards()[1]).toContain('Nothing rendered: the count is 0, and 0 is falsy.');
    expect(cards()[1]).not.toContain('You have');

    await press('Receive a message');
    expect(cards()[0]).toContain('You have 1 unread message.');
    expect(cards()[1]).toContain('You have 1 unread message.');
  });
});
