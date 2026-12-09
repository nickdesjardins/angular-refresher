import { computed, inject, linkedSignal, Service, signal } from '@angular/core';
import { ActivityLog } from '../../core/activity-log/activity-log';
import {
  Destination,
  destinationLabel,
  Product,
  SHIPPING_OPTIONS,
  ShippingId,
  ShippingOption,
} from './catalog-data';
import { formatPrice } from './price-pipe';

export interface CartLine {
  readonly product: Product;
  readonly quantity: number;
}

/**
 * The selected shipping method and how it got selected, so the UI can explain what the
 * linkedSignal did: `kept` = still offered after a destination change, `reset` = it wasn't.
 */
export type ShippingChoice =
  | { readonly reason: 'default' | 'picked' | 'kept'; readonly option: ShippingOption }
  | { readonly reason: 'reset'; readonly option: ShippingOption; readonly replaced: ShippingOption };

function describeShippingChange(choice: ShippingChoice): string {
  switch (choice.reason) {
    case 'reset':
      return `reset shipping from ${choice.replaced.label} to ${choice.option.label}`;
    case 'kept':
      return `kept ${choice.option.label} (now ${formatPrice(choice.option.priceCents)})`;
    case 'default':
      // No previous value: nothing had read the linkedSignal before the destination changed.
      return `started at the default, ${choice.option.label}`;
    case 'picked':
      // Not produced by a destination change; listed so the switch stays exhaustive.
      return `holds ${choice.option.label}`;
  }
}

/** Upper bound for one cart line. QuantityStepper receives the same number as its `max`. */
export const MAX_QUANTITY = 99;
/** 10% off orders whose subtotal reaches $100. */
export const DISCOUNT_THRESHOLD_CENTS = 10_000;
export const DISCOUNT_RATE = 0.1;
/** Sales tax, applied to the discounted subtotal (not to shipping). */
export const TAX_RATE = 0.08;

/**
 * A signal store: the cart's state lives in private writable signals; everything else is a
 * read-only view of it, and only the methods below can change it.
 *
 *   private signal()  ──>  public asReadonly() / computed() / linkedSignal()  ──>  templates, effects
 *            ^
 *            └── add(), setQuantity(), remove(), clear(), setDestination(), chooseShipping()
 *
 * Why `@Service({ autoProvided: false })` and not a root `@Service()`?
 * The cart belongs to this page. SignalsLab lists CartStore in its `providers`, so the lab and every
 * component inside it (catalog, cards, cart panel, effect) inject the SAME instance, and Angular
 * destroys it when you navigate away: the next visit starts with an empty cart. A root singleton
 * would survive navigation and keep its state for the whole session. `autoProvided: false` also
 * turns a forgotten `providers` entry into a "no provider" error instead of a silent fallback to
 * an app-wide instance.
 *
 * Every write is logged to the ActivityLog with the source "signals", so the lab's log shows the
 * synchronous writes next to the effect runs they cause (source "effect", see cart-logger.ts).
 */
@Service({ autoProvided: false })
export class CartStore {
  private readonly log = inject(ActivityLog);

  // --- State: private and writable -------------------------------------------------------------
  private readonly _lines = signal<readonly CartLine[]>([]);
  private readonly _destination = signal<Destination>('domestic');

  // --- Public read-only views -------------------------------------------------------------------
  readonly lines = this._lines.asReadonly();
  readonly destination = this._destination.asReadonly();

  // --- Derived state: computed() caches each value until a signal it read changes ---------------
  readonly itemCount = computed(() => this._lines().reduce((sum, line) => sum + line.quantity, 0));
  readonly isEmpty = computed(() => this._lines().length === 0);
  /** Quantity per product id, for "2 in your cart" badges on the product cards. */
  readonly quantities = computed<ReadonlyMap<string, number>>(
    () => new Map(this._lines().map((line) => [line.product.id, line.quantity])),
  );
  readonly subtotal = computed(() =>
    this._lines().reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0),
  );
  readonly discount = computed(() =>
    this.subtotal() >= DISCOUNT_THRESHOLD_CENTS ? Math.round(this.subtotal() * DISCOUNT_RATE) : 0,
  );
  readonly tax = computed(() => Math.round((this.subtotal() - this.discount()) * TAX_RATE));
  readonly shippingOptions = computed(() => SHIPPING_OPTIONS[this._destination()]);

  /**
   * linkedSignal(): writable (the user picks a method) but re-derived whenever its source changes.
   * When the destination changes, keep the previous choice if the new destination offers it,
   * otherwise fall back to that destination's first option. The `previous` argument is what makes
   * "keep if still valid" possible; the shorthand `linkedSignal(() => options()[0])` would always reset.
   *
   * Like computed(), it is lazy: `previous` is the last value it actually held, so it only exists
   * once something has read the signal (here, the ShippingPicker template on its first render).
   * Explicit type arguments <Source, Value> are needed when the computation uses `previous`.
   */
  private readonly _shippingChoice = linkedSignal<readonly ShippingOption[], ShippingChoice>({
    source: this.shippingOptions,
    computation: (options, previous) => {
      if (!previous) {
        return { reason: 'default', option: options[0] };
      }
      // Same id, but take the option object from the NEW list: prices differ per destination.
      const same = options.find((option) => option.id === previous.value.option.id);
      return same
        ? { reason: 'kept', option: same }
        : { reason: 'reset', option: options[0], replaced: previous.value.option };
    },
  });

  readonly shippingChoice = this._shippingChoice.asReadonly();
  readonly shipping = computed(() => this._shippingChoice().option);
  readonly shippingCost = computed(() => (this.isEmpty() ? 0 : this.shipping().priceCents));
  readonly total = computed(
    () => this.subtotal() - this.discount() + this.tax() + this.shippingCost(),
  );

  // --- Writes: immutable updates only (new arrays/objects, never in-place edits) ----------------

  /** Adds `quantity` of a product, merging with an existing line (capped at MAX_QUANTITY). */
  add(product: Product, quantity = 1): void {
    const amount = Math.trunc(quantity);
    if (!Number.isFinite(amount) || amount < 1) {
      return; // NaN would otherwise poison every computed total
    }
    const existing = this._lines().find((line) => line.product.id === product.id);
    const current = existing?.quantity ?? 0;
    const next = Math.min(MAX_QUANTITY, current + amount);
    if (next === current) {
      // Already at the cap. Don't write: a new array with the same content would still notify
      // every consumer (signals compare references), only to recompute the same totals.
      this.log.add(
        'signals',
        `add() skipped: ${product.name} is already at the maximum (${MAX_QUANTITY})`,
        'warn',
      );
      return;
    }
    this._lines.update((lines) =>
      existing
        ? lines.map((line) => (line === existing ? { ...line, quantity: next } : line))
        : [...lines, { product, quantity: next }],
    );
    this.log.add('signals', `lines.update(): added ${next - current} × ${product.name}`);
  }

  /** Sets a line's quantity (capped at MAX_QUANTITY); 0 or less removes the line. */
  setQuantity(productId: string, quantity: number): void {
    if (!Number.isFinite(quantity)) {
      return;
    }
    const next = Math.min(MAX_QUANTITY, Math.trunc(quantity));
    if (next < 1) {
      this.remove(productId);
      return;
    }
    const line = this._lines().find((candidate) => candidate.product.id === productId);
    if (!line || line.quantity === next) {
      // Nothing changes, so don't write: the array keeps its identity and no computed re-runs.
      return;
    }
    this._lines.update((lines) =>
      lines.map((candidate) => (candidate === line ? { ...candidate, quantity: next } : candidate)),
    );
    this.log.add('signals', `lines.update(): ${line.product.name} quantity ${line.quantity} → ${next}`);
  }

  remove(productId: string): void {
    const line = this._lines().find((candidate) => candidate.product.id === productId);
    if (!line) {
      return;
    }
    this._lines.update((lines) => lines.filter((candidate) => candidate !== line));
    this.log.add('signals', `lines.update(): removed ${line.product.name}`);
  }

  clear(): void {
    if (this._lines().length === 0) {
      return;
    }
    this._lines.set([]);
    this.log.add('signals', 'lines.set([]): cart emptied');
  }

  setDestination(destination: Destination): void {
    if (destination === this._destination()) {
      return;
    }
    this._destination.set(destination);
    // linkedSignal (like computed) recomputes lazily: reading it here pulls the re-derived choice.
    this.log.add(
      'signals',
      `destination.set('${destination}'): linkedSignal ${describeShippingChange(this._shippingChoice())} for ${destinationLabel(destination)}`,
    );
  }

  /** The user's explicit choice: a plain set() on the linkedSignal. */
  chooseShipping(id: ShippingId): void {
    const option = this.shippingOptions().find((candidate) => candidate.id === id);
    if (!option || option.id === this.shipping().id) {
      return;
    }
    this._shippingChoice.set({ reason: 'picked', option });
    this.log.add('signals', `shippingChoice.set(): picked ${option.label}`);
  }
}
