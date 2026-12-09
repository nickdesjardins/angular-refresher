import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, map, Subject } from 'rxjs';
import { uniqueId } from '../../../shared/utils/unique-id';

export const SEARCH_DEBOUNCE_MS = 300;

const TERMS = ['signal()', 'computed()', 'effect()', 'linkedSignal()', 'resource()', 'httpResource()'];

/**
 * Testing-guide example: a search box that waits for a pause in typing (RxJS debounceTime) and
 * exposes the result as a signal with toSignal(). Tested in term-search.spec.ts with Vitest fake
 * timers, so the test controls time instead of waiting 300 real milliseconds.
 */
@Component({
  selector: 'app-term-search',
  template: `
    <label [for]="inputId" class="field-label">Search API names</label>
    <input [id]="inputId" class="field-input mt-1" type="search" (input)="onInput($event)" />
    <ul class="mt-2 list-disc pl-5">
      @for (term of matches(); track term) {
        <li>{{ term }}</li>
      }
    </ul>
  `,
})
export class TermSearch {
  protected readonly inputId = uniqueId('term-search');
  private readonly typed$ = new Subject<string>();

  protected readonly matches = toSignal(
    this.typed$.pipe(
      debounceTime(SEARCH_DEBOUNCE_MS),
      map((text) => text.trim().toLowerCase()),
      distinctUntilChanged(),
      map((query) => (query ? TERMS.filter((term) => term.toLowerCase().includes(query)) : [])),
    ),
    { initialValue: [] },
  );

  protected onInput(event: Event): void {
    this.typed$.next((event.target as HTMLInputElement).value);
  }
}
