import { Component, computed, inject } from '@angular/core';
import { uniqueId } from '../../shared/utils/unique-id';
import { CartStore } from './cart-store';
import { DESTINATIONS, destinationLabel, isDestination } from './catalog-data';
import { formatPrice, PricePipe } from './price-pipe';

/**
 * Destination + shipping method, the live demo for linkedSignal() (see CartStore._shippingChoice).
 * The note below the options is a computed() over the linkedSignal's value: it says whether the
 * last destination change kept the user's method or reset it.
 */
@Component({
  selector: 'app-shipping-picker',
  imports: [PricePipe],
  template: `
    <div class="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <h4 class="text-sm font-semibold text-slate-900">Delivery</h4>

      <label [for]="destinationId" class="field-label mt-2">Destination</label>
      <select
        #destinationSelect
        [id]="destinationId"
        class="field-input mt-1"
        (change)="selectDestination(destinationSelect.value)"
      >
        @for (destination of destinations; track destination.id) {
          <option [value]="destination.id" [selected]="destination.id === cart.destination()">
            {{ destination.label }}
          </option>
        }
      </select>

      <fieldset class="mt-3">
        <legend class="field-label">Shipping method</legend>
        <div class="mt-1 space-y-1.5">
          @for (option of cart.shippingOptions(); track option.id) {
            <label class="flex cursor-pointer items-start gap-2 text-sm text-slate-800">
              <input
                type="radio"
                class="mt-0.5 size-4 accent-violet-700"
                [name]="radioGroupName"
                [value]="option.id"
                [checked]="option.id === cart.shipping().id"
                (change)="cart.chooseShipping(option.id)"
              />
              <span>
                <span class="font-medium text-slate-900">{{ option.label }}</span>
                · {{ option.priceCents | price }}
                <span class="block text-xs text-slate-600">{{ option.eta }}</span>
              </span>
            </label>
          }
        </div>
      </fieldset>

      <p
        role="status"
        class="mt-3 text-sm"
        [class.text-slate-700]="!wasReset()"
        [class.font-medium]="wasReset()"
        [class.text-amber-900]="wasReset()"
      >
        {{ note() }}
      </p>
    </div>
  `,
  host: { class: 'block' },
})
export class ShippingPicker {
  protected readonly cart = inject(CartStore);

  protected readonly destinations = DESTINATIONS;
  protected readonly destinationId = uniqueId('destination');
  protected readonly radioGroupName = uniqueId('shipping-method');

  protected readonly wasReset = computed(() => this.cart.shippingChoice().reason === 'reset');

  /** Derived, human-readable explanation of the linkedSignal's latest value. */
  protected readonly note = computed(() => {
    const choice = this.cart.shippingChoice();
    const where = destinationLabel(this.cart.destination());
    switch (choice.reason) {
      case 'reset':
        return `${choice.replaced.label} isn't offered for ${where}, so the linkedSignal reset the method to ${choice.option.label}.`;
      case 'kept':
        return `${choice.option.label} is offered for ${where} too, so the linkedSignal kept it (now ${formatPrice(choice.option.priceCents)}).`;
      case 'picked':
        return `You picked ${choice.option.label}. Now change the destination.`;
      default:
        return `${choice.option.label} is the default for ${where}. Pick another method, then change the destination.`;
    }
  });

  protected selectDestination(value: string): void {
    if (isDestination(value)) {
      this.cart.setDestination(value);
    }
  }
}
