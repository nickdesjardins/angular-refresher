import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { firstValueFrom, fromEvent, takeUntil } from 'rxjs';
import { AngularFeature } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';
import { describeHttpError } from '../shared/http-error';
import { ResourceState } from './resource-state';

/**
 * resource(): params + a Promise-based loader. Use it when the data comes from something that
 * speaks Promises (fetch, an SDK, IndexedDB) rather than Observables.
 *
 * When params change, resource() aborts the previous load through `abortSignal`. A loader that
 * ignores the signal still has its stale result discarded, but the work keeps running; honouring
 * it actually cancels. HttpClient has no AbortSignal option, so takeUntil(fromEvent(...)) is the
 * bridge: the abort event unsubscribes, and unsubscribing cancels the HTTP request.
 */
@Component({
  selector: 'app-feature-filter-card',
  imports: [ResourceState],
  template: `
    <div class="panel flex h-full flex-col gap-4">
      <div>
        <h3 class="font-mono text-lg font-semibold text-slate-900">resource()</h3>
        <p class="mt-1 text-sm text-slate-700">
          <code class="code-inline">GET /api/features?q=</code> from an async loader that honours
          <code class="code-inline">abortSignal</code>.
        </p>
      </div>

      <div>
        <label class="field-label" [for]="inputId">Filter features (no debounce)</label>
        <input
          #filterBox
          type="search"
          class="field-input mt-1"
          autocomplete="off"
          [id]="inputId"
          [attr.aria-describedby]="hintId"
          [value]="filter()"
          (input)="filter.set(filterBox.value)"
        />
        <p class="field-hint" [id]="hintId">
          Every keystroke is a new params value, so the previous load is aborted: watch for “cancelled” in the
          activity log. Try “sig”, then “zzz”.
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-secondary" [disabled]="!canReload()" (click)="features.reload()">
          reload()
        </button>
        <button type="button" class="btn btn-secondary" [disabled]="!canEditLocally()" (click)="clearLocally()">
          Clear locally: set([])
        </button>
      </div>

      <app-resource-state
        label="resource()"
        [status]="features.status()"
        [isLoading]="features.isLoading()"
        [hasValue]="features.hasValue()"
      />

      <div class="min-h-28 rounded-lg bg-slate-50 p-3 text-sm">
        @switch (features.status()) {
          @case ('idle') {
            <p class="text-slate-700">Type to load. value() is the defaultValue, an empty array.</p>
          }
          @case ('loading') {
            <p class="text-slate-700">Loading…</p>
          }
          @case ('error') {
            <p class="font-medium text-rose-800">{{ errorText() }}</p>
          }
          @default {
            @let list = features.value();
            @if (features.error()) {
              <!-- reload() after an error: value() is the defaultValue again, so don't call it a result. -->
              <p class="text-slate-700">Reloading…</p>
            } @else if (list.length === 0) {
              <p class="text-slate-700">
                @if (features.status() === 'local') {
                  Emptied locally with set([]); no request was made. reload() fetches the server copy again.
                } @else {
                  No features match “{{ filter().trim() }}”: an empty result, not an error.
                }
              </p>
            } @else {
              @if (features.status() === 'reloading') {
                <p class="mb-1 text-xs font-medium text-indigo-900">Reloading: the previous value stays visible.</p>
              }
              <ul class="space-y-1">
                @for (item of list; track item.id) {
                  <li class="text-slate-800">
                    {{ item.name }} <span class="text-xs text-slate-600">({{ item.category }})</span>
                  </li>
                }
              </ul>
            }
          }
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class FeatureFilterCard {
  private readonly http = inject(HttpClient);

  protected readonly inputId = uniqueId('feature-filter');
  protected readonly hintId = uniqueId('feature-filter-hint');
  protected readonly filter = signal('');

  protected readonly features = resource({
    // A new object per keystroke. undefined (empty box) → status 'idle', the loader isn't called.
    params: () => {
      const q = this.filter().trim();
      return q ? { q } : undefined;
    },
    loader: ({ params, abortSignal }) =>
      firstValueFrom(
        this.http
          .get<AngularFeature[]>('/api/features', { params: { q: params.q } })
          .pipe(takeUntil(fromEvent(abortSignal, 'abort'))),
      ),
    // value() returns this instead of undefined while idle or loading. Side effect: hasValue()
    // is true in those states too (it only checks for undefined and errors).
    defaultValue: [],
  });

  protected readonly errorText = computed(() => describeHttpError(this.features.error()));

  protected readonly canReload = computed(() => {
    const status = this.features.status();
    return status !== 'idle' && status !== 'loading';
  });

  protected readonly canEditLocally = computed(() => {
    const status = this.features.status();
    return status === 'resolved' || status === 'local';
  });

  protected clearLocally(): void {
    this.features.set([]);
  }
}
