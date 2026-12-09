import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityLog } from '../../core/activity-log/activity-log';
import { ActivityLogPanel } from '../../core/activity-log/activity-log-panel';
import { Callout } from '../../shared/ui/callout';
import { CodeBlock } from '../../shared/ui/code-block';
import { DemoSection } from '../../shared/ui/demo-section';
import { PageHeader } from '../../shared/ui/page-header';
import { ThenNow } from '../../shared/ui/then-now';
import { CartLogger } from './cart-logger';
import { CartPanel } from './cart-panel';
import { CartStore } from './cart-store';
import { SPOTLIGHT_PRODUCT } from './catalog-data';
import { EqualityDemo } from './equality-demo';
import { MemoDemo } from './memo-demo';
import { CartAddition, ProductCard } from './product-card';
import { ProductCatalog } from './product-catalog';
import { QuantityStepper } from './quantity-stepper';
import * as snippets from './signals.snippets';
import { UntrackedDemo } from './untracked-demo';

/** In-page table of contents; each id is a DemoSection `sectionId`. */
const SECTIONS: readonly { readonly id: string; readonly label: string }[] = [
  { id: 'playground', label: 'Playground' },
  { id: 'signal-computed', label: 'signal() and computed()' },
  { id: 'reactive-graph', label: 'What re-renders, and why' },
  { id: 'memo', label: 'Lazy and memoised' },
  { id: 'component-api', label: 'input(), output() and model()' },
  { id: 'linked-signal', label: 'linkedSignal()' },
  { id: 'effect', label: 'effect()' },
  { id: 'untracked-equality', label: 'untracked() and equality' },
  { id: 'signal-store', label: 'Signal stores' },
];

/**
 * Signals & State Lab (route `/signals`, prerendered at build time).
 *
 * This page component only composes the demos. Each demo component owns its own state:
 * - ProductCatalog: filter signals + computed() list          - CartPanel: reads the store
 * - ProductCard / QuantityStepper: input(), output(), model() - ShippingPicker: linkedSignal()
 * - CartLogger: effect() with onCleanup                       - MemoDemo, UntrackedDemo, EqualityDemo
 *
 * `providers: [CartStore]` creates one cart per visit to this page, shared by everything rendered
 * inside it (see the comment on CartStore for why it isn't a root singleton).
 */
@Component({
  selector: 'app-signals-lab',
  imports: [
    PageHeader,
    DemoSection,
    CodeBlock,
    ThenNow,
    Callout,
    RouterLink,
    ActivityLogPanel,
    ProductCatalog,
    CartPanel,
    CartLogger,
    ProductCard,
    QuantityStepper,
    MemoDemo,
    UntrackedDemo,
    EqualityDemo,
  ],
  templateUrl: './signals-lab.html',
  providers: [CartStore],
})
export class SignalsLab {
  protected readonly cart = inject(CartStore);
  private readonly log = inject(ActivityLog);

  protected readonly snippets = snippets;
  protected readonly sections = SECTIONS;

  // effect() demo: CartLogger, and therefore its effect, exists only while this is true.
  protected readonly loggerOn = signal(true);

  // input()/output() demo: the spotlight card and the last payload its output emitted.
  protected readonly spotlight = SPOTLIGHT_PRODUCT;
  private readonly lastAddition = signal<CartAddition | null>(null);
  protected readonly lastPayload = computed(() => {
    const addition = this.lastAddition();
    return addition
      ? JSON.stringify({ product: addition.product.name, quantity: addition.quantity })
      : 'Nothing emitted yet.';
  });

  // model() demo: a WritableSignal owned by this parent, bound with [(quantity)].
  protected readonly tickets = signal(2);

  protected onSpotlightAdd(addition: CartAddition): void {
    this.lastAddition.set(addition);
    this.cart.add(addition.product, addition.quantity);
  }

  protected toggleLogger(): void {
    const on = !this.loggerOn();
    this.loggerOn.set(on);
    this.log.add(
      'effect',
      on
        ? 'CartLogger created: its new effect runs once to record a baseline, then on every change.'
        : 'CartLogger destroyed by @if, so Angular destroyed its effect too.',
    );
  }
}
