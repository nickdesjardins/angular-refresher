import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { CartStore, MAX_QUANTITY } from './cart-store';
import { formatPrice, PricePipe } from './price-pipe';
import { QuantityStepper } from './quantity-stepper';
import { ShippingPicker } from './shipping-picker';

/**
 * The cart: reads CartStore signals directly in the template. No subscribe(), no async pipe, no
 * copies in fields; when a store signal changes, Angular re-renders the views that read it (this
 * one, and the catalog when the cart quantities change) and skips the rest.
 */
@Component({
  selector: 'app-cart-panel',
  imports: [PricePipe, QuantityStepper, ShippingPicker],
  template: `
    <div class="panel">
      <div class="flex items-center justify-between gap-2">
        <h3 #heading tabindex="-1" class="text-lg font-semibold text-slate-900">Your cart</h3>
        <span class="rounded-full bg-violet-100 px-2.5 py-0.5 text-sm font-semibold text-violet-900">
          {{ cart.itemCount() }} {{ cart.itemCount() === 1 ? 'item' : 'items' }}
        </span>
      </div>
      <p role="status" class="mt-1 text-sm text-slate-700">{{ status() }}</p>

      @if (!cart.isEmpty()) {
        <ul class="mt-3 divide-y divide-slate-200 border-y border-slate-200">
          <!-- track by id: a quantity change replaces the line OBJECT (immutable update), but the
               <li> and its stepper are kept, so keyboard focus stays on the "+" button. -->
          @for (line of cart.lines(); track line.product.id) {
            <li class="py-3">
              <div class="flex items-baseline justify-between gap-3">
                <p class="font-medium text-slate-900">{{ line.product.name }}</p>
                <p class="font-mono text-sm text-slate-900">
                  {{ line.product.priceCents * line.quantity | price }}
                </p>
              </div>
              <p class="text-xs text-slate-600">{{ line.product.priceCents | price }} each</p>
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
                <!-- The long form of [(quantity)]: the value lives in the store, so the change is
                     routed through a store method instead of being written into the line object. -->
                <app-quantity-stepper
                  label="Quantity"
                  [max]="maxQuantity"
                  [quantity]="line.quantity"
                  (quantityChange)="cart.setQuantity(line.product.id, $event)"
                />
                <button
                  type="button"
                  class="btn btn-secondary px-2.5 py-1 text-xs"
                  (click)="remove(line.product.id)"
                >
                  Remove<span class="sr-only"> {{ line.product.name }}</span>
                </button>
              </div>
            </li>
          }
        </ul>
      }

      <app-shipping-picker class="mt-4" />

      <dl class="mt-4 space-y-1 text-sm">
        <div class="flex justify-between gap-3">
          <dt class="text-slate-700">Subtotal</dt>
          <dd class="font-mono text-slate-900">{{ cart.subtotal() | price }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-slate-700">Discount <span class="text-xs">(10% from $100)</span></dt>
          <dd class="font-mono text-slate-900">−{{ cart.discount() | price }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-slate-700">Tax <span class="text-xs">(8%)</span></dt>
          <dd class="font-mono text-slate-900">{{ cart.tax() | price }}</dd>
        </div>
        <div class="flex justify-between gap-3">
          <dt class="text-slate-700">Shipping <span class="text-xs">({{ cart.shipping().label }})</span></dt>
          <dd class="font-mono text-slate-900">{{ cart.shippingCost() | price }}</dd>
        </div>
        <div class="flex justify-between gap-3 border-t border-slate-200 pt-2 text-base font-semibold">
          <dt class="text-slate-900">Total</dt>
          <dd class="font-mono text-slate-900">{{ cart.total() | price }}</dd>
        </div>
      </dl>

      @if (!cart.isEmpty()) {
        <button type="button" class="btn btn-secondary mt-4 w-full" (click)="clear()">Empty the cart</button>
      }
    </div>
  `,
})
export class CartPanel {
  protected readonly cart = inject(CartStore);
  protected readonly maxQuantity = MAX_QUANTITY;

  /** Announced politely after every change (the element exists from the first render). */
  protected readonly status = computed(() => {
    const count = this.cart.itemCount();
    return count === 0
      ? 'Your cart is empty. Add something from the catalog.'
      : `${count} ${count === 1 ? 'item' : 'items'}, total ${formatPrice(this.cart.total())}.`;
  });

  /** Focus target after a line (and the button that was clicked) disappears. */
  private readonly heading = viewChild.required<ElementRef<HTMLHeadingElement>>('heading');

  protected remove(productId: string): void {
    this.cart.remove(productId);
    this.heading().nativeElement.focus();
  }

  protected clear(): void {
    this.cart.clear();
    this.heading().nativeElement.focus();
  }
}
