import { httpResource } from '@angular/common/http';
import { Component, computed, DestroyRef, ElementRef, inject, input, linkedSignal, viewChild } from '@angular/core';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { AngularFeature, FeatureCategory, FeatureSort } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';
import { httpErrorText } from '../http-error-text';
import { LAB_PATHS } from '../lab-paths';
import { RichText } from '../../../shared/ui/rich-text';
import { FEATURE_CATEGORIES, toFeatureCategory, toFeatureSort, toSearchText } from './feature-filters';

/** Typing pause before the search text is written to the URL. */
export const SEARCH_DEBOUNCE_MS = 300;

/**
 * /routing/features?q=&category=&sort= : the URL is the single source of truth for the filters.
 *
 * - withComponentInputBinding() binds the query params to the inputs below (no ActivatedRoute
 *   subscription). Input transforms turn missing or invalid values into defaults.
 * - The controls only WRITE to the URL (router.navigate with queryParamsHandling: 'merge'), and
 *   the list is an httpResource whose request is computed from the inputs, so it re-fetches
 *   whenever the URL changes: via the controls, Back/Forward, or a pasted link.
 * - Because the URL is the model, these are plain native controls rather than a form model.
 *
 * THEN: `this.route.queryParamMap.subscribe(...)` → `this.http.get(...).subscribe(...)` →
 * assign to fields, plus unsubscribing in ngOnDestroy and cancelling stale requests by hand.
 */
@Component({
  selector: 'app-feature-list',
  imports: [RouterLink, RichText],
  template: `
    <div class="space-y-5">
      <div>
        <h3 #heading data-route-focus tabindex="-1" class="text-xl font-semibold text-slate-900">Feature catalogue</h3>
        <p class="mt-1 text-sm leading-relaxed text-slate-700">
          Filters live in the URL's query params, which arrive as this component's inputs. Change them
          below, then try the browser's Back button, or
          <a class="link" [routerLink]="missingFeatureLink">open a feature that does not exist</a>.
        </p>
      </div>

      <!-- Messages sent by featureResolver's RedirectCommand. The live region is always present, so
           the message is also announced when the redirect lands on this same, reused component. -->
      <div role="status">
        @if (missing(); as id) {
          <div data-route-focus tabindex="-1" class="rounded-lg border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950">
            <p>
              <strong>There is no feature "{{ id }}".</strong> The API answered 404, so
              <code class="code-inline">featureResolver</code> returned a
              <code class="code-inline">RedirectCommand</code> to this list with
              <code class="code-inline">?missing={{ id }}</code>.
            </p>
            <button type="button" class="btn btn-secondary mt-2 px-2.5 py-1 text-xs" (click)="dismissNotice()">
              Dismiss message
            </button>
          </div>
        } @else if (failed(); as id) {
          <div data-route-focus tabindex="-1" class="rounded-lg border border-rose-700 bg-rose-50 p-3 text-sm text-rose-900">
            <p>
              <strong>Could not open "{{ id }}".</strong> The request failed even after a retry (is the
              failure mode set to "always"?), so <code class="code-inline">featureResolver</code> redirected here
              with <code class="code-inline">?failed={{ id }}</code>.
            </p>
            <button type="button" class="btn btn-secondary mt-2 px-2.5 py-1 text-xs" (click)="dismissNotice()">
              Dismiss message
            </button>
          </div>
        }
      </div>

      <form role="search" aria-label="Filter features" class="grid grid-cols-1 gap-4 sm:grid-cols-2" (submit)="onSubmit($event)">
        <div>
          <label class="field-label" [for]="ids.search">Search</label>
          <input
            #searchBox
            type="search"
            class="field-input mt-1"
            autocomplete="off"
            [id]="ids.search"
            [value]="searchText()"
            [attr.aria-describedby]="ids.searchHint"
            (input)="onSearchInput(searchBox.value)"
          />
          <p class="field-hint" [id]="ids.searchHint">
            Written to <code class="code-inline">?q=</code> {{ debounceMs }} ms after you stop typing (or on Enter),
            with <code class="code-inline">replaceUrl</code> so typing does not add a history entry per keystroke.
          </p>
        </div>
        <div>
          <label class="field-label" [for]="ids.category">Category</label>
          <select
            #categorySelect
            class="field-input mt-1"
            [id]="ids.category"
            (change)="setCategory(categorySelect.value)"
          >
            <option value="" [selected]="!category()">All categories</option>
            @for (option of categories; track option) {
              <option [value]="option" [selected]="option === category()">{{ option }}</option>
            }
          </select>
        </div>
        <fieldset>
          <legend class="field-label">Sort by</legend>
          <div class="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-800">
            <label class="inline-flex items-center gap-2">
              <input type="radio" value="name" [name]="ids.sort" [checked]="sort() === 'name'" (change)="setSort('name')" />
              Name
            </label>
            <label class="inline-flex items-center gap-2">
              <input
                type="radio"
                value="version"
                [name]="ids.sort"
                [checked]="sort() === 'version'"
                (change)="setSort('version')"
              />
              Version introduced
            </label>
          </div>
        </fieldset>
        <div class="flex items-end">
          <button type="button" class="btn btn-secondary" [disabled]="!hasFilters()" (click)="clearFilters()">
            Clear filters
          </button>
        </div>
      </form>

      <div class="rounded-lg bg-slate-100 p-3">
        <p class="text-xs font-semibold tracking-wide text-slate-700 uppercase">Component inputs right now</p>
        <dl class="mt-2 grid grid-cols-1 gap-2 font-mono text-sm sm:grid-cols-3">
          @for (entry of inputValues(); track entry.name) {
            <div class="rounded bg-white px-2 py-1">
              <dt class="inline text-slate-600">{{ entry.name }} =</dt>
              <dd class="inline text-slate-900">{{ entry.value }}</dd>
            </div>
          }
        </dl>
      </div>

      <p role="status" class="text-sm font-medium text-slate-800">{{ statusText() }}</p>

      @if (features.error(); as error) {
        <div class="rounded-lg border border-rose-700 bg-rose-50 p-3 text-sm text-rose-900">
          <p>Could not load the features ({{ errorText(error) }}).</p>
          <button type="button" class="btn btn-secondary mt-2" [disabled]="features.isLoading()" (click)="retry()">
            {{ features.isLoading() ? 'Retrying…' : 'Try again' }}
          </button>
        </div>
      } @else if (features.isLoading()) {
        <div class="space-y-2" aria-hidden="true">
          <div class="h-16 animate-pulse rounded-lg bg-slate-100"></div>
          <div class="h-16 animate-pulse rounded-lg bg-slate-100"></div>
          <div class="h-16 animate-pulse rounded-lg bg-slate-100"></div>
        </div>
      } @else {
        <ul class="divide-y divide-slate-200 rounded-lg border border-slate-200">
          @for (feature of features.value(); track feature.id) {
            <li class="px-3 py-2.5">
              <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <a class="link" [routerLink]="[featuresPath, feature.id]">{{ feature.name }}</a>
                <span class="rounded bg-slate-100 px-1.5 text-xs text-slate-700">
                  {{ feature.category }} · since v{{ feature.introduced }}
                </span>
              </div>
              <p class="mt-1 text-sm text-slate-700"><app-rich-text [text]="feature.summary" /></p>
            </li>
          } @empty {
            <li class="px-3 py-4 text-sm text-slate-700">Nothing matches these filters.</li>
          }
        </ul>
      }
    </div>
  `,
})
export class FeatureList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly searchBox = viewChild.required<ElementRef<HTMLInputElement>>('searchBox');

  // ---- Bound from the URL by withComponentInputBinding() -------------------------------------
  /** `?q=`: search text. */
  readonly q = input<string, string | undefined>('', { transform: toSearchText });
  /** `?category=`: one of FEATURE_CATEGORIES, or undefined for "all". */
  readonly category = input<FeatureCategory | undefined, string | undefined>(undefined, {
    transform: toFeatureCategory,
  });
  /** `?sort=`: `name` (default) or `version`. */
  readonly sort = input<FeatureSort, string | undefined>('name', { transform: toFeatureSort });
  /** `?missing=`: set by featureResolver's RedirectCommand after a 404. */
  readonly missing = input<string>();
  /** `?failed=`: set by featureResolver's RedirectCommand after any other error. */
  readonly failed = input<string>();

  protected readonly categories = FEATURE_CATEGORIES;
  protected readonly featuresPath = LAB_PATHS.features;
  protected readonly missingFeatureLink = [LAB_PATHS.features, 'does-not-exist'];
  protected readonly debounceMs = SEARCH_DEBOUNCE_MS;
  protected readonly errorText = httpErrorText;
  protected readonly ids = {
    search: uniqueId('feature-search'),
    searchHint: uniqueId('feature-search-hint'),
    category: uniqueId('feature-category'),
    sort: uniqueId('feature-sort'),
  };

  /** The value this component just wrote to `?q=`, until the URL catches up (see `searchText`). */
  private pushedQuery: string | null = null;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  /**
   * What the search box shows. linkedSignal = writable local state that resets when its source
   * (the `q` input, i.e. the URL) changes: Back/Forward or "Clear filters" overwrite it.
   * The one exception is the URL catching up with our own write: the user may already have typed
   * more since, so their newer text is kept.
   */
  protected readonly searchText = linkedSignal<string, string>({
    source: this.q,
    computation: (q, previous) => {
      const isOwnWrite = previous !== undefined && q === this.pushedQuery;
      // Single use: only the first change of `q` after the write can be its echo, so a later
      // Back/Forward to the same value still updates the box. (A plain field, not a signal:
      // a computation must not write signals.)
      this.pushedQuery = null;
      return isOwnWrite ? previous.value : q;
    },
  });

  /**
   * Re-fetches whenever the request below changes (i.e. whenever the inputs change); a request
   * still in flight is cancelled. Every call goes through the interceptor chain.
   */
  protected readonly features = httpResource<readonly AngularFeature[]>(
    () => {
      const params: Record<string, string> = { sort: this.sort() };
      const q = this.q();
      const category = this.category();
      if (q) {
        params['q'] = q;
      }
      if (category) {
        params['category'] = category;
      }
      return { url: '/api/features', params };
    },
    { defaultValue: [] },
  );

  protected readonly hasFilters = computed(() => !!this.q() || !!this.category() || this.sort() !== 'name');

  protected readonly inputValues = computed(() => [
    { name: 'q', value: JSON.stringify(this.q()) },
    { name: 'category', value: this.category() === undefined ? 'undefined' : JSON.stringify(this.category()) },
    { name: 'sort', value: JSON.stringify(this.sort()) },
  ]);

  /** Text for the polite live region above the list. */
  protected readonly statusText = computed(() => {
    if (this.features.error()) {
      return 'The feature list failed to load.';
    }
    if (this.features.isLoading()) {
      return 'Loading features…';
    }
    const count = this.features.value().length;
    return count === 1 ? '1 feature found.' : `${count} features found.`;
  });

  constructor() {
    // A pending debounce must not navigate after the user has left this page.
    inject(DestroyRef).onDestroy(() => clearTimeout(this.searchTimer));
  }

  protected onSearchInput(value: string): void {
    this.searchText.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      if (this.isLeavingPage()) {
        // The user clicked a link to another page meanwhile, and its resolver may still be running:
        // writing ?q= now would start a newer navigation, which cancels that one. Drop the unsent
        // text instead, so the box matches the URL again if that navigation redirects back here.
        this.searchText.set(this.q());
        return;
      }
      this.applySearch();
    }, SEARCH_DEBOUNCE_MS);
  }

  /** Enter in the search box submits the form: apply the text immediately. */
  protected onSubmit(event: Event): void {
    event.preventDefault();
    this.applySearch();
  }

  protected setCategory(value: string): void {
    this.updateQueryParams({ category: value || null });
  }

  protected setSort(value: FeatureSort): void {
    // The default value is left out of the URL to keep links short.
    this.updateQueryParams({ sort: value === 'name' ? null : value });
  }

  protected clearFilters(): void {
    clearTimeout(this.searchTimer);
    this.searchText.set('');
    // This button is disabled once nothing is filtered, which would drop keyboard focus to <body>:
    // move focus to the search box, the natural next step.
    this.searchBox().nativeElement.focus();
    this.updateQueryParams({ q: null, category: null, sort: null });
  }

  /**
   * "Try again" is disabled while reloading and disappears with the error box on success, so
   * keyboard focus moves to the page heading first instead of falling back to <body>.
   */
  protected retry(): void {
    this.heading().nativeElement.focus();
    this.features.reload();
  }

  protected dismissNotice(): void {
    // The focused button is about to disappear, and query-param-only navigations do not move focus
    // (core/a11y/route-focus.ts), so move it to the page heading instead of losing it to <body>.
    this.heading().nativeElement.focus();
    this.updateQueryParams({}, { replaceUrl: true });
  }

  /**
   * True while a navigation to a different path is pending. `Router.currentNavigation` is a signal
   * holding the in-flight navigation (null when idle); query-param-only navigations keep the path.
   */
  private isLeavingPage(): boolean {
    const pending = this.router.currentNavigation();
    if (!pending) {
      return false;
    }
    const pathOf = (url: string) => url.split(/[?#]/)[0];
    const target = this.router.serializeUrl(pending.finalUrl ?? pending.extractedUrl);
    return pathOf(target) !== pathOf(this.router.url);
  }

  private applySearch(): void {
    clearTimeout(this.searchTimer);
    const q = this.searchText().trim();
    if (q === this.q()) {
      return;
    }
    this.pushedQuery = q;
    this.updateQueryParams({ q: q || null }, { replaceUrl: true });
  }

  /**
   * Navigates to the same route with changed query params.
   * - `queryParamsHandling: 'merge'` keeps the other params; a `null` value removes a param.
   * - The resolver's one-off messages (`missing`, `failed`) are always dropped.
   * - `replaceUrl: true` replaces the current history entry instead of pushing a new one.
   */
  private updateQueryParams(changes: Params, options: { replaceUrl?: boolean } = {}): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { ...changes, missing: null, failed: null },
      queryParamsHandling: 'merge',
      replaceUrl: options.replaceUrl ?? false,
      // Same page: keep the scroll position (withInMemoryScrolling would jump to the top).
      scroll: 'manual',
    });
  }
}
