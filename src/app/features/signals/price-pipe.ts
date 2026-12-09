import { Pipe, PipeTransform } from '@angular/core';

/**
 * The platform's own formatter (available in browsers and in Node during prerendering, with the
 * same output). Angular's `formatCurrency()`/`CurrencyPipe` would work too, but they pull Angular's
 * locale and currency tables into the shared initial bundle, even though only this lazy page uses them.
 */
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Formats integer cents as US dollars: 12900 → "$129.00". */
export function formatPrice(cents: number): string {
  return usd.format(cents / 100);
}

/**
 * `{{ product.priceCents | price }}`.
 *
 * Pipes are pure by default: Angular calls `transform()` again only when the input value changes,
 * the same "cache until a dependency changes" idea as computed(). Standalone pipes are imported
 * directly into the components that use them (THEN: declared in an NgModule).
 */
@Pipe({ name: 'price' })
export class PricePipe implements PipeTransform {
  transform(cents: number): string {
    return formatPrice(cents);
  }
}
