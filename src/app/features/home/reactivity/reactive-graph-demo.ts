import {
  afterNextRender,
  Component,
  computed,
  effect,
  inject,
  Injector,
  signal,
  untracked,
} from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { uniqueId } from '../../../shared/utils/unique-id';
import { GraphNode } from './graph-node';

const PRODUCTS: readonly string[] = ['coffee beans', 'green tea', 'cocoa'];
const START = { price: 12, quantity: 2 } as const;
const MIN = 1;
const MAX = 99;

const clamp = (value: number) => Math.min(MAX, Math.max(MIN, value));

/** Values and run counters captured before and after an action. */
interface Snapshot {
  readonly price: number;
  readonly quantity: number;
  readonly product: string;
  readonly total: number;
  readonly totalRuns: number;
  readonly effectRuns: number;
}

/** What changed or re-ran during the last action: drives the highlighting. */
export interface GraphChanges {
  readonly label: string;
  readonly price: boolean;
  readonly quantity: boolean;
  readonly product: boolean;
  readonly totalRecomputed: boolean;
  readonly totalChanged: boolean;
  readonly effectRan: boolean;
  readonly templateUpdated: boolean;
  readonly total: number;
}

/** Plain-language summary of an action, shown in the live status line. */
export function describeChanges(changes: GraphChanges | null): string {
  if (!changes) {
    return 'No action yet. Use the buttons: every node that changed or re-ran gets highlighted.';
  }
  const changed = (['price', 'quantity', 'product'] as const).filter((name) => changes[name]);
  if (changed.length === 0) {
    return `${changes.label}: no signal changed value (writing an equal value is ignored), so nothing downstream ran.`;
  }
  const steps = [`${changed.join(' and ')} changed`];
  if (!changes.totalRecomputed) {
    steps.push('total was not recomputed (none of its dependencies changed)');
  } else if (changes.totalChanged) {
    steps.push(`total recomputed to $${changes.total}`);
  } else {
    steps.push(`total recomputed but is still $${changes.total}, so its consumers were not notified`);
  }
  steps.push(changes.effectRan ? 'the effect ran and logged it' : 'the effect did not run');
  steps.push(changes.templateUpdated ? 'the template updated its text' : 'the template output did not change');
  return `${changes.label}: ${steps.join(' → ')}.`;
}

/**
 * price × quantity → computed total → template + effect, with the reactive graph drawn live.
 *
 * The demo itself is four lines (two signals, a computed, an effect). The rest is instrumentation
 * that measures what really re-ran: a plain counter inside the computed, a counter inside the
 * effect, and an after-render snapshot to compare with the values captured before each click.
 */
@Component({
  selector: 'app-reactive-graph-demo',
  imports: [GraphNode],
  template: `
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
      <div class="panel space-y-4">
        <h4 class="font-semibold text-slate-900">Change the inputs</h4>
        <div class="flex items-center justify-between gap-3">
          <span [id]="priceLabelId" class="text-sm font-medium text-slate-800">Price</span>
          <div role="group" [attr.aria-labelledby]="priceLabelId" class="flex items-center gap-2">
            <button type="button" class="btn btn-secondary px-3" (click)="changePrice(-1)">
              −<span class="sr-only"> Decrease price</span>
            </button>
            <span class="w-12 text-center font-mono text-slate-900 tabular-nums">\${{ price() }}</span>
            <button type="button" class="btn btn-secondary px-3" (click)="changePrice(1)">
              +<span class="sr-only"> Increase price</span>
            </button>
          </div>
        </div>
        <div class="flex items-center justify-between gap-3">
          <span [id]="quantityLabelId" class="text-sm font-medium text-slate-800">Quantity</span>
          <div role="group" [attr.aria-labelledby]="quantityLabelId" class="flex items-center gap-2">
            <button type="button" class="btn btn-secondary px-3" (click)="changeQuantity(-1)">
              −<span class="sr-only"> Decrease quantity</span>
            </button>
            <span class="w-12 text-center font-mono text-slate-900 tabular-nums">{{ quantity() }}</span>
            <button type="button" class="btn btn-secondary px-3" (click)="changeQuantity(1)">
              +<span class="sr-only"> Increase quantity</span>
            </button>
          </div>
        </div>
        <div class="flex flex-col gap-2 border-t border-slate-200 pt-4">
          <button type="button" class="btn btn-secondary justify-start" (click)="swap()">
            Swap price and quantity
          </button>
          <button type="button" class="btn btn-secondary justify-start" (click)="setSameQuantity()">
            Set quantity to {{ quantity() }} again
          </button>
          <button type="button" class="btn btn-secondary justify-start" (click)="renameProduct()">
            Rename the product
          </button>
          <button type="button" class="btn btn-secondary justify-start" (click)="reset()">Reset</button>
        </div>
      </div>

      <figure class="panel min-w-0" [attr.aria-labelledby]="captionId">
        <figcaption [id]="captionId" class="text-sm text-slate-700">
          <span class="font-semibold text-slate-900">Reactive graph.</span> Producers feed a computed;
          the template and an effect consume them. Green nodes changed or re-ran in the last action.
        </figcaption>
        <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)]">
          <div>
            <p class="text-xs font-semibold tracking-wide text-slate-600 uppercase">Producers</p>
            <ul class="mt-2 space-y-2">
              <li>
                <app-graph-node name="price" kind="signal" [value]="'$' + price()" detail="read by total and the template" [updated]="changes()?.price ?? null" />
              </li>
              <li>
                <app-graph-node name="quantity" kind="signal" [value]="'' + quantity()" detail="read by total and the template" [updated]="changes()?.quantity ?? null" />
              </li>
              <li>
                <app-graph-node name="product" kind="signal" [value]="product()" detail="read by the template only" [updated]="changes()?.product ?? null" />
              </li>
            </ul>
          </div>
          <p aria-hidden="true" class="hidden self-center text-2xl text-slate-500 md:block">→</p>
          <div>
            <p class="text-xs font-semibold tracking-wide text-slate-600 uppercase">Derived</p>
            <ul class="mt-2 space-y-2">
              <li>
                <!-- [value] reads total() before [detail] reads the run counter. -->
                <app-graph-node
                  name="total"
                  kind="computed"
                  [value]="'$' + total()"
                  [detail]="'price × quantity · recomputed ' + totalRuns + '×'"
                  [updated]="changes()?.totalRecomputed ?? null"
                />
              </li>
            </ul>
          </div>
          <p aria-hidden="true" class="hidden self-center text-2xl text-slate-500 md:block">→</p>
          <div>
            <p class="text-xs font-semibold tracking-wide text-slate-600 uppercase">Consumers</p>
            <ul class="mt-2 space-y-2">
              <li>
                <app-graph-node
                  name="template"
                  kind="template"
                  [value]="quantity() + ' × ' + product() + ' = $' + total()"
                  detail="reads price, quantity, product, total"
                  [updated]="changes()?.templateUpdated ?? null"
                />
              </li>
              <li>
                <app-graph-node
                  name="effect"
                  kind="effect"
                  [value]="'ran ' + effectRuns() + '×'"
                  detail="reads total; logs every change"
                  [updated]="changes()?.effectRan ?? null"
                />
              </li>
            </ul>
          </div>
        </div>
      </figure>
    </div>
    <p role="status" class="mt-4 rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-800">{{ status() }}</p>
  `,
  host: { class: 'block' },
})
export class ReactiveGraphDemo {
  private readonly log = inject(ActivityLog);
  private readonly injector = inject(Injector);

  // ---- Instrumentation ------------------------------------------------------------------------
  /**
   * How many times the computed below actually ran. A plain field on purpose: writing a signal
   * inside computed() throws NG0600. It is only read by the template right after total().
   */
  protected totalRuns = 0;
  protected readonly effectRuns = signal(0);
  private readonly lastAction = signal<{ label: string; before: Snapshot; after: Snapshot } | null>(null);

  // ---- The reactive graph ---------------------------------------------------------------------
  protected readonly price = signal<number>(START.price);
  protected readonly quantity = signal<number>(START.quantity);
  protected readonly product = signal(PRODUCTS[0]);

  /** Lazy and memoised: runs only when price or quantity changed AND something reads total(). */
  protected readonly total = computed(() => {
    this.totalRuns++;
    return this.price() * this.quantity();
  });

  // ---- Derived view state ---------------------------------------------------------------------
  protected readonly changes = computed<GraphChanges | null>(() => {
    const action = this.lastAction();
    if (!action) {
      return null;
    }
    const { before, after } = action;
    const price = before.price !== after.price;
    const quantity = before.quantity !== after.quantity;
    const product = before.product !== after.product;
    const totalChanged = before.total !== after.total;
    return {
      label: action.label,
      price,
      quantity,
      product,
      totalRecomputed: after.totalRuns > before.totalRuns,
      totalChanged,
      effectRan: after.effectRuns > before.effectRuns,
      templateUpdated: price || quantity || product || totalChanged,
      total: after.total,
    };
  });
  protected readonly status = computed(() => describeChanges(this.changes()));

  protected readonly priceLabelId = uniqueId('graph-price');
  protected readonly quantityLabelId = uniqueId('graph-quantity');
  protected readonly captionId = uniqueId('graph-caption');

  constructor() {
    // A side effect: log every change of total. It also runs once at start-up (on the server
    // too), which is why the first run only remembers the value instead of logging it.
    let previous: number | undefined;
    effect(() => {
      const total = this.total(); // the only tracked read
      untracked(() => {
        this.effectRuns.update((n) => n + 1);
        if (previous !== undefined) {
          this.log.add('effect', `Price × quantity demo: total changed from $${previous} to $${total}`);
        }
      });
      previous = total;
    });
  }

  protected changePrice(delta: number): void {
    this.act(delta > 0 ? 'Price +1' : 'Price −1', () => this.price.update((p) => clamp(p + delta)));
  }

  protected changeQuantity(delta: number): void {
    this.act(delta > 0 ? 'Quantity +1' : 'Quantity −1', () =>
      this.quantity.update((q) => clamp(q + delta)),
    );
  }

  /** Both inputs change but their product does not: watch the effect stay quiet. */
  protected swap(): void {
    this.act('Swap price and quantity', () => {
      const price = this.price();
      this.price.set(this.quantity());
      this.quantity.set(price);
    });
  }

  /** signal.set() with an equal value (Object.is) notifies nobody. */
  protected setSameQuantity(): void {
    this.act(`Set quantity to ${this.quantity()} again`, () => this.quantity.set(this.quantity()));
  }

  /** product is read by the template only, so total is not recomputed. */
  protected renameProduct(): void {
    this.act('Rename the product', () =>
      this.product.update((name) => PRODUCTS[(PRODUCTS.indexOf(name) + 1) % PRODUCTS.length]),
    );
  }

  protected reset(): void {
    this.act('Reset', () => {
      this.price.set(START.price);
      this.quantity.set(START.quantity);
      this.product.set(PRODUCTS[0]);
    });
  }

  /**
   * Runs a change, then measures once Angular has rendered: by then the computed and the effect
   * have run (or not). afterNextRender needs an injector here because a click handler is not an
   * injection context; it never runs on the server.
   */
  private act(label: string, change: () => void): void {
    const before = this.snapshot();
    change();
    afterNextRender(() => this.lastAction.set({ label, before, after: this.snapshot() }), {
      injector: this.injector,
    });
  }

  private snapshot(): Snapshot {
    return untracked(() => ({
      price: this.price(),
      quantity: this.quantity(),
      product: this.product(),
      total: this.total(),
      totalRuns: this.totalRuns,
      effectRuns: this.effectRuns(),
    }));
  }
}
