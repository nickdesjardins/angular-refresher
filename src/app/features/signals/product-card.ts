import { booleanAttribute, Component, computed, input, output, signal } from '@angular/core';
import { categoryLabel, Product } from './catalog-data';
import { PricePipe } from './price-pipe';
import { QuantityStepper } from './quantity-stepper';

/** Payload of ProductCard's `addToCart` output. */
export interface CartAddition {
  readonly product: Product;
  readonly quantity: number;
}

/** How many of a product can be added in one click. */
export const MAX_PER_ADD = 10;

/**
 * Presentational card: data comes in through signal inputs, user intent goes out through an
 * output. It doesn't know CartStore exists; the parent decides what "add to cart" means.
 *
 *   <app-product-card [product]="p" [inCart]="2" (addToCart)="cart.add($event.product, $event.quantity)" />
 *   <app-product-card [product]="p" featured />
 */
@Component({
  selector: 'app-product-card',
  imports: [PricePipe, QuantityStepper],
  template: `
    <article
      class="flex h-full flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm"
      [class.border-slate-200]="!featured()"
      [class.border-violet-600]="featured()"
      [class.ring-2]="featured()"
      [class.ring-violet-200]="featured()"
    >
      <div class="flex flex-wrap items-start justify-between gap-2">
        <h4 class="font-semibold text-slate-900">{{ product().name }}</h4>
        @if (featured()) {
          <span class="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-900">
            Staff pick
          </span>
        }
      </div>
      <p class="text-sm text-slate-700">{{ product().description }}</p>
      <p class="flex items-baseline justify-between gap-2">
        <span class="text-lg font-semibold text-slate-900">{{ product().priceCents | price }}</span>
        <span class="text-xs font-medium text-slate-600">{{ category() }}</span>
      </p>
      <div class="mt-auto space-y-3">
        <!-- Two-way binding to a local WritableSignal: the stepper writes, this card reads. -->
        <app-quantity-stepper [(quantity)]="quantity" [max]="maxPerAdd" />
        <button type="button" class="btn btn-primary w-full" (click)="add()">
          Add {{ quantity() }} to cart<span class="sr-only">: {{ product().name }}</span>
        </button>
        @if (quantityInCart() > 0) {
          <p class="text-sm font-medium text-emerald-800">{{ quantityInCart() }} in your cart</p>
        }
      </div>
    </article>
  `,
  host: { class: 'block h-full' },
})
export class ProductCard {
  /** Required: a parent that forgets `[product]` gets a compile-time error, not a runtime crash. */
  readonly product = input.required<Product>();

  /**
   * `booleanAttribute` lets parents write a bare attribute: `<app-product-card featured />`.
   * A static attribute always passes a string, and the bare one is "" (falsy!); the transform
   * turns "" and "true" into true, while `[featured]="flag"` bindings keep working.
   */
  readonly featured = input(false, { transform: booleanAttribute });

  /**
   * `alias` gives the input a public (template) name that differs from the class field: parents
   * bind `[inCart]`, the class reads `quantityInCart()`. Typical use: keeping a public binding name
   * stable after renaming the field. Use it sparingly; matching names are easier to follow.
   */
  readonly quantityInCart = input(0, { alias: 'inCart' });

  /** Typed custom event, no RxJS: output() returns a small OutputEmitterRef with emit(). */
  readonly addToCart = output<CartAddition>();

  /** Local UI state: how many to add. It only matters inside this card, so it isn't in the store. */
  protected readonly quantity = signal(1);
  protected readonly maxPerAdd = MAX_PER_ADD;
  protected readonly category = computed(() => categoryLabel(this.product().category));

  protected add(): void {
    this.addToCart.emit({ product: this.product(), quantity: this.quantity() });
    this.quantity.set(1);
  }
}
