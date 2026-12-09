import { CurrencyPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';

interface Product {
  readonly id: string;
  readonly name: string;
  readonly price: number;
}

const PRODUCTS: readonly Product[] = [
  { id: 'mug', name: 'Angular mug', price: 12.5 },
  { id: 'tee', name: 'Signals T-shirt', price: 24 },
  { id: 'hoodie', name: 'Zoneless hoodie', price: 49 },
];
const FREE_SHIPPING_FROM = 50;
const SHIPPING_FEE = 4.95;
const MAX_QTY = 20;

/** `valueAsNumber` is NaN for an empty field, so NaN fails the integer check too. */
function isValidQty(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_QTY;
}

/**
 * `@let` declares a read-only template variable: compute a value once, then reuse it in several
 * bindings. Angular re-evaluates the expression whenever what it reads changes (here the `price`
 * and `qty` signals), like any other binding.
 *
 * When to prefer computed() instead: when the class (or a test) needs the value too, or when the
 * logic deserves a name and a unit test. @let is for template-local convenience.
 */
@Component({
  selector: 'app-order-summary',
  imports: [CurrencyPipe],
  template: `
    <div class="panel space-y-5">
      <div>
        <h3 class="text-lg font-semibold text-slate-900">Computing once, using three times</h3>
        <p class="mt-1 leading-relaxed text-slate-700">
          The template declares <code class="code-inline">subtotal</code>,
          <code class="code-inline">shipping</code> and <code class="code-inline">total</code> with
          &#64;let and reuses <code class="code-inline">subtotal</code> and
          <code class="code-inline">shipping</code> in several places below.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label [for]="productFieldId" class="field-label">Product</label>
          <select
            #productSelect
            class="field-input mt-1"
            [id]="productFieldId"
            (change)="selectedId.set(productSelect.value)"
          >
            @for (product of products; track product.id) {
              <option [value]="product.id" [selected]="product.id === selectedId()">
                {{ product.name }} ({{ product.price | currency }})
              </option>
            }
          </select>
        </div>
        <div>
          <label [for]="qtyFieldId" class="field-label">Quantity</label>
          <input
            #qtyInput
            type="number"
            min="1"
            [max]="maxQty"
            class="field-input mt-1"
            [id]="qtyFieldId"
            [value]="qty()"
            [attr.aria-invalid]="qtyRejected()"
            [attr.aria-describedby]="qtyHintId + ' ' + qtyErrorId"
            (input)="setQty(qtyInput.valueAsNumber)"
            (change)="checkQty(qtyInput.valueAsNumber)"
          />
          <p [id]="qtyHintId" class="field-hint">Whole number from 1 to {{ maxQty }}.</p>
          <!-- Always in the DOM (empty when valid), so screen readers announce the text when it appears. -->
          <p [id]="qtyErrorId" class="field-error" aria-live="polite">
            @if (qtyRejected()) {
              Not a whole number from 1 to {{ maxQty }}, so the totals still use {{ qty() }}.
            }
          </p>
        </div>
      </div>

      @let subtotal = price() * qty();
      @let shipping = subtotal >= freeShippingFrom ? 0 : shippingFee;
      @let total = subtotal + shipping;

      <dl class="grid max-w-sm grid-cols-[1fr_auto] gap-x-6 gap-y-1 text-sm">
        <dt class="text-slate-700">Subtotal</dt>
        <dd class="text-right font-mono text-slate-900">{{ subtotal | currency }}</dd>
        <dt class="text-slate-700">Shipping</dt>
        <dd class="text-right font-mono text-slate-900">
          @if (shipping === 0) {
            Free
          } @else {
            {{ shipping | currency }}
          }
        </dd>
        <dt class="border-t border-slate-300 pt-1 font-semibold text-slate-900">Total</dt>
        <dd class="border-t border-slate-300 pt-1 text-right font-mono font-semibold text-slate-900">
          {{ total | currency }}
        </dd>
      </dl>

      <p role="status" class="text-sm text-slate-700">
        @if (shipping === 0) {
          Shipping is free from {{ freeShippingFrom | currency }}.
        } @else {
          Add {{ freeShippingFrom - subtotal | currency }} more for free shipping.
        }
      </p>
    </div>
  `,
  host: { class: 'block' },
})
export class OrderSummary {
  protected readonly products = PRODUCTS;
  protected readonly freeShippingFrom = FREE_SHIPPING_FROM;
  protected readonly shippingFee = SHIPPING_FEE;
  protected readonly maxQty = MAX_QTY;

  protected readonly selectedId = signal(PRODUCTS[0].id);
  protected readonly price = computed(
    () => (PRODUCTS.find((product) => product.id === this.selectedId()) ?? PRODUCTS[0]).price,
  );
  protected readonly qty = signal(2);
  /** True when the committed field value was refused, so the totals no longer match the field. */
  protected readonly qtyRejected = signal(false);

  protected readonly productFieldId = uniqueId('order-product');
  protected readonly qtyFieldId = uniqueId('order-qty');
  protected readonly qtyHintId = uniqueId('order-qty-hint');
  protected readonly qtyErrorId = uniqueId('order-qty-error');

  /**
   * On every keystroke: only valid quantities reach the totals. Empty or out-of-range input is
   * ignored here instead of fighting the user mid-edit (an empty field is normal while retyping).
   */
  protected setQty(value: number): void {
    if (isValidQty(value)) {
      this.qty.set(value);
      this.qtyRejected.set(false);
    }
  }

  /** When the value is committed (blur, Enter, spinner), say so if the totals had to ignore it. */
  protected checkQty(value: number): void {
    this.qtyRejected.set(!isValidQty(value));
  }
}
