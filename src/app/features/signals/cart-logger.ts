import { Component, effect, inject, untracked } from '@angular/core';
import { ActivityLog } from '../../core/activity-log/activity-log';
import { CartStore } from './cart-store';
import { formatPrice } from './price-pipe';

/** How long the cart must stay unchanged before the (simulated) autosave runs. */
export const AUTOSAVE_DELAY_MS = 1500;

/**
 * Owns the lab's effect(). Logging and "saving" are side effects: they push signal state out to
 * something that isn't a signal (the activity log, a server, storage). That's what effects are for.
 * Derived values such as the cart total are computed() in CartStore, never written by an effect.
 *
 * The lab renders this component inside `@if`, so turning it off destroys the component, and with
 * it the effect (effects created in a component are tied to its lifetime).
 */
@Component({
  selector: 'app-cart-logger',
  template: `
    <p class="text-sm text-slate-700">
      <span class="font-semibold text-emerald-800">The effect is running.</span>
      It tracks <code class="code-inline">cart.itemCount()</code> and
      <code class="code-inline">cart.total()</code>, logs every change and "autosaves"
      {{ delaySeconds }} s after the last one.
    </p>
  `,
  host: { class: 'block' },
})
export class CartLogger {
  private readonly cart = inject(CartStore);
  private readonly log = inject(ActivityLog);

  protected readonly delaySeconds = AUTOSAVE_DELAY_MS / 1000;

  constructor() {
    // A plain variable, not a signal: it's bookkeeping for this effect, not state to render.
    let isFirstRun = true;

    // effect() must be created in an injection context: a constructor or field initializer.
    effect((onCleanup) => {
      // Tracked reads: the effect re-runs only when one of these values actually changes.
      // Read them BEFORE any early return, or the effect would have no dependencies at all.
      const items = this.cart.itemCount();
      const total = this.cart.total();

      // Every effect runs once after it is created, including while this page is prerendered on
      // the server. Use that run as the baseline: logging or starting a timer here would make the
      // server HTML differ from the browser's first render.
      if (isFirstRun) {
        isFirstRun = false;
        return;
      }

      const summary = `${items} ${items === 1 ? 'item' : 'items'}, total ${formatPrice(total)}`;
      // untracked(): signals that the logger reads internally can never become dependencies.
      untracked(() => this.log.add('effect', `Cart changed: ${summary}`));

      // Debounced "autosave" (simulated; nothing is stored anywhere).
      let saved = false;
      const timer = setTimeout(() => {
        saved = true;
        this.log.add('effect', `Autosaved: ${summary} (simulated)`, 'success');
      }, AUTOSAVE_DELAY_MS);

      // onCleanup runs right before the NEXT run of this effect, and when the effect is destroyed.
      // Clearing the timer here is what turns "save after every change" into "save once things
      // settle down".
      onCleanup(() => {
        clearTimeout(timer);
        if (!saved) {
          this.log.add('effect', 'onCleanup(): pending autosave cancelled', 'warn');
        }
      });
    });
  }
}
