import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';
import { GlossaryList } from '../shared/glossary-list';
import { GlossarySearch, MIN_QUERY_LENGTH, SEARCH_DEBOUNCE_MS } from './glossary-search';

/**
 * The typeahead's view. All stream logic lives in GlossarySearch; this component only renders
 * `state()` and forwards keystrokes.
 *
 * `providers: [GlossarySearch]` creates one search per typeahead (the service is declared with
 * `autoProvided: false`), and its toSignal()/toObservable() subscriptions end with this component.
 *
 * A single search box doesn't need a form model: the (input) event writes straight into the
 * service's `query` signal. (For real forms with validation, see the Forms lab.)
 */
@Component({
  selector: 'app-glossary-typeahead',
  imports: [GlossaryList],
  providers: [GlossarySearch],
  template: `
    <div>
      <label class="field-label" [for]="inputId">Search the API glossary</label>
      <input
        #box
        type="search"
        class="field-input mt-1"
        autocomplete="off"
        spellcheck="false"
        [id]="inputId"
        [attr.aria-describedby]="hintId"
        [value]="search.query()"
        (input)="search.query.set(box.value)"
      />
      <p class="field-hint" [id]="hintId">
        At least {{ minLength }} characters. The request is sent once you pause for {{ debounceMs }} ms.
      </p>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span class="text-slate-700">Try:</span>
      @for (term of suggestions; track term) {
        <button type="button" class="btn btn-secondary px-2 py-0.5 font-mono text-xs" (click)="suggest(term)">
          {{ term }}
        </button>
      }
      <span class="text-slate-600">(“zzz” finds nothing, “boom” makes the server fail)</span>
    </div>

    <!-- Visual hint only: announcing every keystroke's debounce would be noise for screen readers. -->
    <p class="mt-3 min-h-5 text-sm text-slate-600">
      @if (search.debouncing()) {
        debounceTime({{ debounceMs }}) is holding your keystrokes until you pause…
      }
    </p>

    <!-- Polite live region: it exists from the start, so screen readers announce each new text. -->
    <p role="status" class="min-h-6 font-medium text-slate-900">{{ statusText() }}</p>

    @let state = search.state();
    <div class="mt-2">
      @switch (state.kind) {
        @case ('idle') {
          <p class="text-sm text-slate-700">
            Results appear here. Nothing is requested until the query has {{ minLength }} characters.
          </p>
        }
        @case ('loading') {
          <p class="text-sm text-slate-700">
            Waiting for the server. Type again and switchMap() cancels this request.
          </p>
        }
        @case ('results') {
          <app-glossary-list [entries]="state.results" />
        }
        @case ('empty') {
          <p class="text-sm text-slate-700">
            The glossary has nothing for “{{ state.term }}”. That is a successful, empty response, not an
            error.
          </p>
        }
        @case ('error') {
          <div class="rounded-lg border border-rose-300 bg-rose-50 p-3">
            <p class="text-sm font-medium text-rose-900">{{ state.message }}</p>
            <p class="mt-1 text-sm text-slate-700">
              The catchError() inside switchMap() turned the failure into a value, so the search still
              works: type another term, or retry this one.
            </p>
            <button type="button" class="btn btn-secondary mt-3" (click)="retry()">
              Retry “{{ state.term }}”
            </button>
          </div>
        }
        <!--
          Exhaustiveness check: adding a kind to SearchState without a @case is a compile error.
          The switch reads a property (state.kind), so never(state) names the union being narrowed.
        -->
        @default never(state);
      }
    </div>
  `,
  host: { class: 'block' },
})
export class GlossaryTypeahead {
  protected readonly search = inject(GlossarySearch);
  protected readonly inputId = uniqueId('glossary-query');
  protected readonly hintId = uniqueId('glossary-hint');
  protected readonly minLength = MIN_QUERY_LENGTH;
  protected readonly debounceMs = SEARCH_DEBOUNCE_MS;
  protected readonly suggestions = ['signal', 'resource', 'switchMap', 'zzz', 'boom'];

  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');

  /** One short sentence per state for the live region (empty while idle, so nothing is read out). */
  protected readonly statusText = computed(() => {
    const state = this.search.state();
    switch (state.kind) {
      case 'idle':
        return '';
      case 'loading':
        return `Searching for “${state.term}”…`;
      case 'results':
        return `${state.results.length} ${state.results.length === 1 ? 'result' : 'results'} for “${state.term}”.`;
      case 'empty':
        return `No matches for “${state.term}”.`;
      case 'error':
        return `Search for “${state.term}” failed.`;
    }
  });

  protected suggest(term: string): void {
    this.search.query.set(term);
  }

  protected retry(): void {
    this.search.retry();
    // The Retry button disappears with the error state; put focus back where the user types.
    this.box().nativeElement.focus();
  }
}
