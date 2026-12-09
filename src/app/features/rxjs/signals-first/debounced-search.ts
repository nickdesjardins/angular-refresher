import { httpResource } from '@angular/common/http';
import { Component, computed, debounced, ElementRef, signal, viewChild } from '@angular/core';
import { GlossaryEntry } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';
import { MIN_QUERY_LENGTH, SEARCH_DEBOUNCE_MS } from '../search/glossary-search';
import { describeHttpError } from '../shared/http-error';
import { GlossaryList } from '../shared/glossary-list';

/**
 * The typeahead again, without RxJS: `debounced()` delays the query signal, and `httpResource()`
 * turns the settled query into a request. Cancellation of the stale request comes with the
 * resource. What RxJS's distinctUntilChanged() did is built in: an unchanged settled value
 * doesn't notify, so no request is repeated.
 *
 * EXPERIMENTAL: `debounced()` is `@experimental 22.0`; its API may still change in a minor release.
 */
@Component({
  selector: 'app-debounced-search',
  imports: [GlossaryList],
  template: `
    <label class="field-label" [for]="inputId">Search the API glossary (signals only)</label>
    <input
      #box
      type="search"
      class="field-input mt-1"
      autocomplete="off"
      spellcheck="false"
      [id]="inputId"
      [attr.aria-describedby]="hintId"
      [value]="query()"
      (input)="query.set(box.value)"
    />
    <p class="field-hint" [id]="hintId">
      At least {{ minLength }} characters. debounced() waits for a {{ debounceMs }} ms pause, then httpResource()
      sends the request.
    </p>

    <dl class="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
      <div class="rounded-md bg-slate-50 px-3 py-2">
        <dt class="font-mono text-xs text-slate-700">settledQuery.status()</dt>
        <dd class="font-mono font-semibold text-slate-900">{{ settledQuery.status() }}</dd>
      </div>
      <div class="rounded-md bg-slate-50 px-3 py-2">
        <dt class="font-mono text-xs text-slate-700">results.status()</dt>
        <dd class="font-mono font-semibold text-slate-900">{{ results.status() }}</dd>
      </div>
    </dl>

    <p role="status" class="mt-3 min-h-6 font-medium text-slate-900">{{ statusText() }}</p>

    @if (errorText(); as message) {
      <div class="mt-2 rounded-lg border border-rose-300 bg-rose-50 p-3">
        <p class="text-sm font-medium text-rose-900">{{ message }}</p>
        <button type="button" class="btn btn-secondary mt-3" (click)="retry()">Retry: reload()</button>
      </div>
    } @else if (results.hasValue() && results.value().length > 0) {
      <app-glossary-list class="mt-2" [entries]="results.value()" />
    }
  `,
  host: { class: 'block' },
})
export class DebouncedSearch {
  protected readonly inputId = uniqueId('debounced-query');
  protected readonly hintId = uniqueId('debounced-hint');
  protected readonly minLength = MIN_QUERY_LENGTH;
  protected readonly debounceMs = SEARCH_DEBOUNCE_MS;

  protected readonly query = signal('');
  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');

  /**
   * A Resource, not a Signal: value() is the last settled query, and status() is 'loading' while
   * the timer runs (then 'resolved'). It starts out resolved, with the query's initial value.
   */
  protected readonly settledQuery = debounced(() => this.query().trim(), SEARCH_DEBOUNCE_MS);

  protected readonly results = httpResource<GlossaryEntry[]>(
    () => {
      const q = this.settledQuery.value();
      // undefined → idle: short queries send nothing (and cancel a request in flight).
      return q.length >= MIN_QUERY_LENGTH ? { url: '/api/glossary', params: { q } } : undefined;
    },
    { defaultValue: [] },
  );

  /** Only in the 'error' status: during reload() the old error() is still set, but a retry is running. */
  protected readonly errorText = computed(() =>
    this.results.status() === 'error' ? describeHttpError(this.results.error()) : '',
  );

  /** For the live region. The term is the settled query, the one the results belong to. */
  protected readonly statusText = computed(() => {
    const term = this.settledQuery.value();
    switch (this.results.status()) {
      case 'idle':
        return '';
      case 'loading':
      case 'reloading':
        return `Searching for “${term}”…`;
      case 'error':
        return `Search for “${term}” failed.`;
      case 'resolved':
      case 'local': {
        const count = this.results.value().length;
        if (count === 0) {
          return `No matches for “${term}”.`;
        }
        return `${count} ${count === 1 ? 'result' : 'results'} for “${term}”.`;
      }
    }
  });

  protected retry(): void {
    this.results.reload();
    // The status leaves 'error', so the Retry button disappears: put focus back where the user types.
    this.box().nativeElement.focus();
  }
}
