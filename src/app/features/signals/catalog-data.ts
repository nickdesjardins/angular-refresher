/**
 * Local, constant data for the Signals & State Lab playground (no HTTP on purpose: this page is
 * prerendered, and constant data renders identically on the server and in the browser).
 *
 * Money is stored as integer cents. 0.1 + 0.2 !== 0.3 in floating point, but integer arithmetic on
 * cents is exact, so totals never drift. `formatPrice()` / the `price` pipe format them for display.
 */

export type Category = 'input' | 'audio' | 'displays' | 'desk';

export interface Product {
  readonly id: string;
  readonly name: string;
  readonly category: Category;
  readonly description: string;
  readonly priceCents: number;
}

export const CATEGORIES: readonly { readonly id: Category; readonly label: string }[] = [
  { id: 'input', label: 'Keyboards & mice' },
  { id: 'audio', label: 'Audio' },
  { id: 'displays', label: 'Displays' },
  { id: 'desk', label: 'Desk setup' },
];

export const PRODUCTS: readonly Product[] = [
  {
    id: 'mech-keyboard',
    name: 'Mechanical keyboard',
    category: 'input',
    description: 'Hot-swappable switches in a compact 75% layout.',
    priceCents: 12900,
  },
  {
    id: 'ergo-mouse',
    name: 'Ergonomic mouse',
    category: 'input',
    description: 'Vertical grip that keeps your wrist neutral.',
    priceCents: 5900,
  },
  {
    id: 'trackpad',
    name: 'Wireless trackpad',
    category: 'input',
    description: 'Glass surface with multi-touch gestures.',
    priceCents: 8900,
  },
  {
    id: 'headphones',
    name: 'Noise-cancelling headphones',
    category: 'audio',
    description: 'Over-ear, 30-hour battery, folds flat.',
    priceCents: 24900,
  },
  {
    id: 'usb-mic',
    name: 'USB microphone',
    category: 'audio',
    description: 'Cardioid capsule for clear stand-ups.',
    priceCents: 9900,
  },
  {
    id: 'speakers',
    name: 'Desktop speakers',
    category: 'audio',
    description: 'Compact bookshelf pair with Bluetooth.',
    priceCents: 14900,
  },
  {
    id: 'monitor-4k',
    name: '27-inch 4K monitor',
    category: 'displays',
    description: 'IPS panel, USB-C input with 90 W charging.',
    priceCents: 39900,
  },
  {
    id: 'portable-monitor',
    name: 'Portable monitor',
    category: 'displays',
    description: '15.6-inch USB-C screen for working on the road.',
    priceCents: 19900,
  },
  {
    id: 'monitor-arm',
    name: 'Monitor arm',
    category: 'displays',
    description: 'Gas-spring arm for one 17 to 32-inch screen.',
    priceCents: 7900,
  },
  {
    id: 'desk-lamp',
    name: 'LED desk lamp',
    category: 'desk',
    description: 'Flicker-free, with adjustable colour temperature.',
    priceCents: 4900,
  },
  {
    id: 'laptop-stand',
    name: 'Laptop stand',
    category: 'desk',
    description: 'Aluminium stand that lifts the screen to eye level.',
    priceCents: 3900,
  },
  {
    id: 'cable-kit',
    name: 'Cable management kit',
    category: 'desk',
    description: 'Sleeves, clips and an under-desk tray.',
    priceCents: 2400,
  },
];

/** The product shown in the "input() and output()" section. */
export const SPOTLIGHT_PRODUCT: Product = PRODUCTS[0];

export type Destination = 'domestic' | 'europe' | 'worldwide';

export const DESTINATIONS: readonly { readonly id: Destination; readonly label: string }[] = [
  { id: 'domestic', label: 'Domestic' },
  { id: 'europe', label: 'Europe' },
  { id: 'worldwide', label: 'Rest of the world' },
];

export type ShippingId = 'standard' | 'express' | 'pickup' | 'economy';

export interface ShippingOption {
  readonly id: ShippingId;
  readonly label: string;
  readonly priceCents: number;
  readonly eta: string;
}

/**
 * Shipping methods per destination. The same id can exist for several destinations at different
 * prices (Express is offered domestically and to Europe, never worldwide). The cart's linkedSignal
 * keeps a still-offered choice and resets one that isn't (see cart-store.ts).
 */
export const SHIPPING_OPTIONS: Readonly<Record<Destination, readonly ShippingOption[]>> = {
  domestic: [
    { id: 'standard', label: 'Standard', priceCents: 499, eta: '3 to 5 business days' },
    { id: 'express', label: 'Express', priceCents: 1499, eta: '1 to 2 business days' },
    { id: 'pickup', label: 'Store pickup', priceCents: 0, eta: 'ready tomorrow' },
  ],
  europe: [
    { id: 'standard', label: 'Standard', priceCents: 1499, eta: '5 to 8 business days' },
    { id: 'express', label: 'Express', priceCents: 3499, eta: '2 to 3 business days' },
  ],
  worldwide: [
    { id: 'economy', label: 'Economy', priceCents: 1999, eta: '10 to 20 business days' },
    { id: 'standard', label: 'Standard', priceCents: 2999, eta: '6 to 10 business days' },
  ],
};

export function categoryLabel(id: Category): string {
  return CATEGORIES.find((category) => category.id === id)?.label ?? id;
}

export function destinationLabel(id: Destination): string {
  return DESTINATIONS.find((destination) => destination.id === id)?.label ?? id;
}

export function isDestination(value: string): value is Destination {
  return DESTINATIONS.some((destination) => destination.id === value);
}

export function isCategory(value: string): value is Category {
  return CATEGORIES.some((category) => category.id === value);
}
