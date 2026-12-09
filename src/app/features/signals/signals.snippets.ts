/**
 * Code samples for the Signals & State Lab, rendered by <app-code-block> (never compiled).
 *
 * "Then" samples are older Angular code: NgModules, decorators, constructor injection, RxJS 5 with
 * patch imports and dot-chaining. "Now" samples mirror the real files in this folder (some are
 * shortened excerpts). Backticks and dollar-brace sequences inside samples are escaped.
 */

// --- signal() and computed() -----------------------------------------------------------------

export const catalogState = `
  // product-catalog.ts (excerpt)
  export class ProductCatalog {
    protected readonly cart = inject(CartStore);

    // State: two independent writable signals
    protected readonly query = signal('');
    protected readonly category = signal<CategoryFilter>('all');

    // Derived state: cached, and recomputed only after a signal it read has changed
    private readonly normalizedQuery = computed(() => this.query().trim().toLowerCase());
    private readonly matching = computed(() =>
      PRODUCTS.filter((product) => matchesQuery(product, this.normalizedQuery())),
    );
    protected readonly visibleProducts = computed(() => {
      const category = this.category();
      const matching = this.matching();
      return category === 'all' ? matching : matching.filter((product) => product.category === category);
    });
  }
`;

export const catalogTemplate = `
  <!-- product-catalog.ts (template excerpt) -->
  <input #searchBox type="search" [value]="query()" (input)="query.set(searchBox.value)" />

  <p role="status">Showing {{ visibleProducts().length }} of {{ totalCount }} products</p>

  @for (product of visibleProducts(); track product.id) {
    <app-product-card
      [product]="product"
      [inCart]="cart.quantities().get(product.id) ?? 0"
      (addToCart)="cart.add($event.product, $event.quantity)"
    />
  }
`;

export const subscribeThen = `
  // cart-summary.component.ts (older Angular + RxJS 5)
  import { Component, OnDestroy, OnInit } from '@angular/core';
  import { Subscription } from 'rxjs/Subscription';
  import { CartService } from './cart.service';

  @Component({
    selector: 'app-cart-summary',
    template: '<p>{{ count }} items, total {{ total | currency:"USD":true }}</p>',
  })
  export class CartSummaryComponent implements OnInit, OnDestroy {
    count = 0;
    total = 0;
    private subscriptions: Subscription[] = [];

    constructor(private cart: CartService) {}

    ngOnInit() {
      // Copy every emission into a field. Zone.js notices that a callback ran and
      // re-checks the component tree (with OnPush you also called markForCheck() here).
      this.subscriptions.push(
        this.cart.itemCount$.subscribe(count => this.count = count),
        this.cart.total$.subscribe(total => this.total = total)
      );
    }

    ngOnDestroy() {
      // Forget this and the callbacks keep running after the component is gone.
      this.subscriptions.forEach(subscription => subscription.unsubscribe());
    }
  }
`;

export const subscribeNow = `
  // cart-panel.ts (Angular 22, excerpt)
  @Component({
    selector: 'app-cart-panel',
    imports: [PricePipe],
    template: \`
      <p role="status">{{ status() }}</p>
      <p>Total: {{ cart.total() | price }}</p>
    \`,
  })
  export class CartPanel {
    protected readonly cart = inject(CartStore);

    // Derived from store signals: nothing to subscribe to, nothing to clean up.
    protected readonly status = computed(() => {
      const count = this.cart.itemCount();
      return count === 0
        ? 'Your cart is empty. Add something from the catalog.'
        : \`\${count} \${count === 1 ? 'item' : 'items'}, total \${formatPrice(this.cart.total())}.\`;
    });
  }
  // The template reads cart.total() and status(), so Angular records them as dependencies of
  // this view and re-renders it when they change. On destroy, the dependencies are dropped.
`;

// --- How Angular knows what to re-render -------------------------------------------------------

export const changeDetectionThen = `
  // polyfills.ts + main.ts (older Angular)
  import 'zone.js/dist/zone'; // patches setTimeout, addEventListener, XHR, Promise...

  platformBrowserDynamic().bootstrapModule(AppModule);

  // After ANY patched callback (a click, a timer, an HTTP response), Angular dirty-checked
  // every binding of every component from the root down (ChangeDetectionStrategy.Default).
  // OnPush components were skipped unless an @Input reference changed, an event fired
  // inside them, or someone called ChangeDetectorRef.markForCheck().
`;

export const changeDetectionNow = `
  // app.config.ts (Angular 22): zoneless is the default since v21, OnPush since v22
  export const appConfig: ApplicationConfig = {
    providers: [
      provideZonelessChangeDetection(), // listed only to document it; zone.js isn't installed
      provideRouter(routes /* , ... */),
    ],
  };

  // A component is re-rendered when:
  //  - a signal that its template read has changed (the signal graph notifies the scheduler),
  //  - one of its template or host event listeners ran,
  //  - ComponentRef.setInput() or markForCheck() was called (the async pipe calls markForCheck()).
`;

// --- Lazy and memoised -------------------------------------------------------------------------

export const memoComputed = `
  // memo-demo.ts (excerpt)
  private computations = 0; // a plain field: writing a signal inside computed() throws NG0600

  private readonly lineTotal = computed(() => {
    this.computations++;
    return this.quantity() * this.unitPrice();
  });

  protected readThreeTimes(): void {
    const before = this.computations;
    for (let i = 0; i < 3; i++) {
      this.lineTotal(); // the first read after a change computes, the others hit the cache
    }
    const ran = this.computations - before; // 0 or 1, never 3
    // ...
  }
`;

// --- input(), output() and model() -------------------------------------------------------------

export const inputsThen = `
  // product-card.component.ts (older Angular)
  import { Component, EventEmitter, Input, Output } from '@angular/core';

  @Component({
    selector: 'app-product-card',
    templateUrl: './product-card.component.html',
  })
  export class ProductCardComponent {
    @Input() product: Product;            // nothing stops a parent from forgetting it
    @Input() featured = false;            // <app-product-card featured> passes '' (falsy!)
    @Input('inCart') quantityInCart = 0;  // alias: the decorator argument
    @Output() addToCart = new EventEmitter<CartAddition>();

    quantity = 1;

    add() {
      this.addToCart.emit({ product: this.product, quantity: this.quantity });
      this.quantity = 1;
    }
  }
  // ...and declared in an NgModule: declarations: [ProductCardComponent]
`;

export const inputsNow = `
  // product-card.ts (Angular 22)
  @Component({
    selector: 'app-product-card',
    imports: [PricePipe, QuantityStepper],
    template: \`...\`,
  })
  export class ProductCard {
    readonly product = input.required<Product>();                      // missing binding = compile error
    readonly featured = input(false, { transform: booleanAttribute }); // featured="" → true
    readonly quantityInCart = input(0, { alias: 'inCart' });
    readonly addToCart = output<CartAddition>();

    protected readonly quantity = signal(1);

    protected add(): void {
      this.addToCart.emit({ product: this.product(), quantity: this.quantity() });
      this.quantity.set(1);
    }
  }
`;

export const modelThen = `
  // quantity-stepper.component.ts (older Angular)
  @Component({
    selector: 'app-quantity-stepper',
    template: \`
      <button (click)="step(-1)">-</button> {{ quantity }} <button (click)="step(1)">+</button>
    \`,
  })
  export class QuantityStepperComponent {
    @Input() quantity = 1;
    @Output() quantityChange = new EventEmitter<number>(); // must be named <input>Change
    @Input() min = 1;
    @Input() max = 10; // with max="5" this is the string "5"

    step(delta: number) {
      this.quantity = Math.min(this.max, Math.max(this.min, this.quantity + delta));
      this.quantityChange.emit(this.quantity); // forget this and the parent goes stale
    }
  }

  // parent template:
  // <app-quantity-stepper [(quantity)]="qty"></app-quantity-stepper>
`;

export const modelNow = `
  // quantity-stepper.ts (Angular 22)
  export class QuantityStepper {
    readonly quantity = model(1);                             // input + quantityChange output
    readonly min = input(1, { transform: numberAttribute }); // min="1" → 1, a number
    readonly max = input(10, { transform: numberAttribute });
    readonly label = input('Quantity');

    protected readonly atMin = computed(() => this.quantity() <= this.min());
    protected readonly atMax = computed(() => this.quantity() >= this.max());

    protected step(delta: number): void {
      const next = Math.min(this.max(), Math.max(this.min(), this.quantity() + delta));
      if (next !== this.quantity()) {
        this.quantity.set(next); // also emits quantityChange, so [(quantity)] updates the parent
      }
    }
  }

  // parent template, two-way binding to a WritableSignal:
  // <app-quantity-stepper [(quantity)]="quantity" max="10" />
  // long form, when the value lives in a store:
  // <app-quantity-stepper [quantity]="line.quantity"
  //                       (quantityChange)="cart.setQuantity(line.product.id, $event)" />
`;

export const componentUsage = `
  <!-- signals-lab.html (excerpt) -->
  <app-product-card
    [product]="spotlight"
    featured
    [inCart]="cart.quantities().get(spotlight.id) ?? 0"
    (addToCart)="onSpotlightAdd($event)"
  />

  <app-quantity-stepper [(quantity)]="tickets" min="1" max="5" label="Tickets" />
  <button type="button" (click)="tickets.set(1)">Parent: tickets.set(1)</button>
`;

// --- linkedSignal() ----------------------------------------------------------------------------

export const onChangesThen = `
  // shipping-picker.component.ts (older Angular)
  export class ShippingPickerComponent implements OnChanges {
    @Input() destination: Destination;
    options: ShippingOption[] = [];
    selected: ShippingOption;

    ngOnChanges(changes: SimpleChanges) {
      // Derived state, recomputed by hand, and only when an @Input reference changes.
      if (changes['destination']) {
        this.options = SHIPPING_OPTIONS[this.destination];
        const same = this.options.find(o => this.selected && o.id === this.selected.id);
        this.selected = same || this.options[0];
      }
    }

    choose(option: ShippingOption) {
      this.selected = option;
    }
  }
`;

export const linkedSignalNow = `
  // cart-store.ts (Angular 22, excerpt)
  readonly shippingOptions = computed(() => SHIPPING_OPTIONS[this._destination()]);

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

  // Still writable: the user's pick stands until the destination changes again.
  chooseShipping(id: ShippingId): void {
    const option = this.shippingOptions().find((candidate) => candidate.id === id);
    if (!option || option.id === this.shipping().id) {
      return;
    }
    this._shippingChoice.set({ reason: 'picked', option });
  }
`;

// --- effect() ----------------------------------------------------------------------------------

export const effectNow = `
  // cart-logger.ts (Angular 22, excerpt)
  constructor() {
    let isFirstRun = true;

    effect((onCleanup) => {
      // Tracked reads: the effect re-runs only when one of these values changes.
      const items = this.cart.itemCount();
      const total = this.cart.total();

      // Effects run once when created (also while prerendering): use that run as a baseline.
      if (isFirstRun) {
        isFirstRun = false;
        return;
      }

      const summary = \`\${items} \${items === 1 ? 'item' : 'items'}, total \${formatPrice(total)}\`;
      untracked(() => this.log.add('effect', \`Cart changed: \${summary}\`));

      let saved = false;
      const timer = setTimeout(() => {
        saved = true;
        this.log.add('effect', \`Autosaved: \${summary} (simulated)\`, 'success');
      }, AUTOSAVE_DELAY_MS);

      // Runs before the next run of this effect, and when the effect is destroyed.
      onCleanup(() => {
        clearTimeout(timer);
        if (!saved) {
          this.log.add('effect', 'onCleanup(): pending autosave cancelled', 'warn');
        }
      });
    });
  }
`;

export const effectAntiPattern = `
  // AVOID: copying state into a signal from an effect
  readonly total = signal(0);
  constructor() {
    effect(() => this.total.set(this.subtotal() - this.discount() + this.tax()));
  }
  // total() is stale until the effect runs (later, during change detection), anyone can
  // set() it, and the extra write can cost another change detection pass.

  // PREFER: derive it
  readonly total = computed(() => this.subtotal() - this.discount() + this.tax());
`;

// --- untracked() and equality ------------------------------------------------------------------

export const untrackedNow = `
  // untracked-demo.ts
  protected readonly tracked = computed(() => \`\${this.greeting()}, \${this.name()}!\`);

  // Re-runs only when greeting changes: name is read, but not tracked
  protected readonly snapshot = computed(() => \`\${this.greeting()}, \${untracked(this.name)}!\`);

  // Most common real use, inside an effect (see cart-logger.ts): call other code
  // without letting the signals IT reads become dependencies of the effect.
  untracked(() => this.log.add('effect', \`Cart changed: \${summary}\`));
`;

export const equalityNow = `
  // equality-demo.ts (excerpt)
  export function sameRange(a: PriceRange, b: PriceRange): boolean {
    return a.min === b.min && a.max === b.max;
  }

  private readonly byReference = signal<PriceRange>(RANGES[0]);                   // Object.is
  private readonly byValue = signal<PriceRange>(RANGES[0], { equal: sameRange }); // numbers

  protected setSameNumbers(): void {
    const current = this.byValue();
    this.byReference.set({ ...current }); // new reference: a change, dependents re-run
    this.byValue.set({ ...current });     // sameRange() says equal: the write is ignored
  }

  // computed() and linkedSignal() accept the same { equal } option for their results.
`;

// --- Signal stores -----------------------------------------------------------------------------

export const storeThen = `
  // cart.service.ts (older Angular + RxJS 5)
  import { Injectable } from '@angular/core';
  import { BehaviorSubject } from 'rxjs/BehaviorSubject';
  import { Observable } from 'rxjs/Observable';
  import 'rxjs/add/operator/map';

  @Injectable() // ...and listed in an NgModule: providers: [CartService]
  export class CartService {
    private lines = new BehaviorSubject<CartLine[]>([]);
    lines$: Observable<CartLine[]> = this.lines.asObservable();

    // Each derived stream re-runs its map() for every subscriber, unless you remember to
    // multicast it (publishReplay(1).refCount()).
    itemCount$ = this.lines$.map(lines => lines.reduce((sum, l) => sum + l.quantity, 0));
    subtotal$ = this.lines$.map(lines => lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0));

    add(product: Product, quantity = 1) {
      const lines = this.lines.getValue();
      this.lines.next([...lines, { product, quantity }]);
    }
  }

  // template:
  // {{ cart.itemCount$ | async }} items, {{ cart.subtotal$ | async | currency:'USD':true }}
`;

export const storeNow = `
  // cart-store.ts (Angular 22, excerpt)
  @Service({ autoProvided: false }) // provided by SignalsLab: one cart per visit to the page
  export class CartStore {
    private readonly _lines = signal<readonly CartLine[]>([]);

    readonly lines = this._lines.asReadonly(); // components can read, only the store writes
    readonly itemCount = computed(() => this._lines().reduce((sum, line) => sum + line.quantity, 0));
    readonly subtotal = computed(() =>
      this._lines().reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0),
    );

    add(product: Product, quantity = 1): void {
      const existing = this._lines().find((line) => line.product.id === product.id);
      const current = existing?.quantity ?? 0;
      const next = Math.min(MAX_QUANTITY, current + quantity);
      if (next === current) {
        return; // already at the cap: no write, so nothing downstream re-runs
      }
      // Immutable update: a new array, and a new object for the changed line only.
      this._lines.update((lines) =>
        existing
          ? lines.map((line) => (line === existing ? { ...line, quantity: next } : line))
          : [...lines, { product, quantity: next }],
      );
    }
  }

  // template (computed values are cached, however many bindings read them):
  // {{ cart.itemCount() }} items, {{ cart.subtotal() | price }}
`;

export const storeScope = `
  // signals-lab.ts
  @Component({
    selector: 'app-signals-lab',
    templateUrl: './signals-lab.html',
    // One CartStore per SignalsLab instance: the lab and every component inside it inject this
    // same instance, and Angular destroys it when the user navigates away.
    providers: [CartStore],
  })
  export class SignalsLab {
    protected readonly cart = inject(CartStore);
  }

  // The alternative, an app-wide singleton that survives navigation:
  // @Service()
  // export class CartStore { ... }
`;
