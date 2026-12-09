import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { uniqueId } from '../../shared/utils/unique-id';
import { CartStore } from './cart-store';
import { CATEGORIES, Category, isCategory, Product, PRODUCTS } from './catalog-data';
import { ProductCard } from './product-card';

type CategoryFilter = Category | 'all';

interface CategoryOption {
  readonly id: CategoryFilter;
  readonly label: string;
  readonly count: number;
}

function matchesQuery(product: Product, query: string): boolean {
  return (
    query === '' ||
    product.name.toLowerCase().includes(query) ||
    product.description.toLowerCase().includes(query)
  );
}

/**
 * The catalog: two filter signals and a small graph of computed() values.
 *
 *   query ──> matching ──┬──> visibleProducts ──> template (cards, "6 of 12")
 *   category ────────────┘
 *             matching ─────> categoryOptions ──> template (<option> counts)
 *
 * Changing the category re-runs `visibleProducts` (and `hasFilters`); `matching` and
 * `categoryOptions` keep their cached values because `query` didn't change. Adding to the cart
 * re-runs none of them: they never read a cart signal.
 */
@Component({
  selector: 'app-product-catalog',
  imports: [ProductCard],
  template: `
    <div class="panel">
      <h3 [id]="headingId" class="text-lg font-semibold text-slate-900">Catalog</h3>

      <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <div>
          <label [for]="searchId" class="field-label">Search products</label>
          <input
            #searchBox
            [id]="searchId"
            type="search"
            class="field-input mt-1"
            autocomplete="off"
            [attr.aria-describedby]="searchHintId"
            [value]="query()"
            (input)="query.set(searchBox.value)"
          />
          <p [id]="searchHintId" class="field-hint">Matches names and descriptions as you type.</p>
        </div>
        <div>
          <label [for]="categoryId" class="field-label">Category</label>
          <select
            #categorySelect
            [id]="categoryId"
            class="field-input mt-1"
            (change)="selectCategory(categorySelect.value)"
          >
            @for (option of categoryOptions(); track option.id) {
              <option [value]="option.id" [selected]="option.id === category()">
                {{ option.label }} ({{ option.count }})
              </option>
            }
          </select>
        </div>
      </div>

      <div class="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-3">
        <!-- Exists from the first render, so screen readers announce each new count. -->
        <p role="status" class="text-sm font-medium text-slate-800">
          Showing {{ visibleProducts().length }} of {{ totalCount }} products
        </p>
        @if (hasFilters()) {
          <button type="button" class="btn btn-secondary px-2.5 py-1 text-xs" (click)="clearFilters()">
            Clear filters
          </button>
        }
      </div>

      <ul class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2" [attr.aria-labelledby]="headingId">
        <!-- track by id: when the list is filtered, cards that stay visible keep their DOM and state. -->
        @for (product of visibleProducts(); track product.id) {
          <li>
            <app-product-card
              [product]="product"
              [inCart]="cart.quantities().get(product.id) ?? 0"
              (addToCart)="cart.add($event.product, $event.quantity)"
            />
          </li>
        } @empty {
          <li class="rounded-lg border border-dashed border-slate-400 p-6 text-center text-slate-700 sm:col-span-2">
            No products match these filters.
          </li>
        }
      </ul>
    </div>
  `,
})
export class ProductCatalog {
  protected readonly cart = inject(CartStore);

  // Local UI state: two independent writable signals.
  protected readonly query = signal('');
  protected readonly category = signal<CategoryFilter>('all');

  // Derived state. Nothing is copied by hand, so nothing can get out of sync.
  private readonly normalizedQuery = computed(() => this.query().trim().toLowerCase());
  private readonly matching = computed(() =>
    PRODUCTS.filter((product) => matchesQuery(product, this.normalizedQuery())),
  );
  protected readonly visibleProducts = computed(() => {
    const category = this.category();
    const matching = this.matching();
    return category === 'all' ? matching : matching.filter((product) => product.category === category);
  });
  protected readonly categoryOptions = computed<readonly CategoryOption[]>(() => {
    const matching = this.matching();
    return [
      { id: 'all', label: 'All categories', count: matching.length },
      ...CATEGORIES.map((category) => ({
        id: category.id,
        label: category.label,
        count: matching.filter((product) => product.category === category.id).length,
      })),
    ];
  });
  protected readonly hasFilters = computed(() => this.query() !== '' || this.category() !== 'all');

  protected readonly totalCount = PRODUCTS.length;
  protected readonly headingId = uniqueId('catalog-heading');
  protected readonly searchId = uniqueId('catalog-search');
  protected readonly searchHintId = uniqueId('catalog-search-hint');
  protected readonly categoryId = uniqueId('catalog-category');

  /** Signal-based view query. THEN: a decorator-based view query on an ElementRef field. */
  private readonly searchBox = viewChild.required<ElementRef<HTMLInputElement>>('searchBox');

  protected selectCategory(value: string): void {
    this.category.set(value === 'all' || !isCategory(value) ? 'all' : value);
  }

  /**
   * The "Clear filters" button disappears once the filters are cleared, which would drop keyboard
   * focus on <body>. Moving focus to the search box keeps the user in place (WCAG 2.4.3).
   */
  protected clearFilters(): void {
    this.query.set('');
    this.category.set('all');
    this.searchBox().nativeElement.focus();
  }
}
