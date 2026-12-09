import { Component, input, model } from '@angular/core';
import { uniqueId } from '../../shared/utils/unique-id';
import { AreaFilter } from './cheat-sheet-filter';
import { CHEAT_SHEET_AREAS, CheatSheetArea } from './then-vs-now.data';

/**
 * The search box and area toggles above the cheat-sheet table.
 *
 * `query` and `area` are model() signals: the parent binds them with [(query)] and [(area)], and
 * this component both shows and changes them. THEN: a decorated input plus a matching
 * "queryChange" output for every two-way property.
 *
 * A single filter box needs no form library: the (input) listener writes the signal, and the
 * [value] binding writes it back when "Clear filters" resets it.
 */
@Component({
  selector: 'app-cheat-sheet-filters',
  template: `
    <div class="panel space-y-5">
      <div>
        <label class="field-label" [for]="searchId">Search every column</label>
        <input
          #searchBox
          type="search"
          autocomplete="off"
          spellcheck="false"
          class="field-input mt-1.5 max-w-xl"
          [id]="searchId"
          [attr.aria-describedby]="hintId"
          [value]="query()"
          (input)="query.set(searchBox.value)"
        />
        <p class="field-hint" [id]="hintId">
          Ignores case. Rows must contain every word you type, for example “guard deprecated”.
        </p>
      </div>

      <fieldset>
        <legend class="field-label">Area</legend>
        <div class="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            class="btn"
            [class]="area() === 'all' ? 'btn-primary' : 'btn-secondary'"
            [attr.aria-pressed]="area() === 'all'"
            (click)="area.set('all')"
          >
            All areas
            <span
              class="rounded-full px-1.5 text-xs tabular-nums"
              [class]="area() === 'all' ? 'bg-white text-violet-800' : 'bg-slate-100 text-slate-700'"
              >{{ total() }}<span class="sr-only"> rows</span></span
            >
          </button>
          @for (option of areas; track option) {
            @let pressed = area() === option;
            <button
              type="button"
              class="btn"
              [class]="pressed ? 'btn-primary' : 'btn-secondary'"
              [attr.aria-pressed]="pressed"
              (click)="toggleArea(option)"
            >
              {{ option }}
              <span
                class="rounded-full px-1.5 text-xs tabular-nums"
                [class]="pressed ? 'bg-white text-violet-800' : 'bg-slate-100 text-slate-700'"
                >{{ counts().get(option) ?? 0 }}<span class="sr-only"> rows</span></span
              >
            </button>
          }
        </div>
      </fieldset>

      <button type="button" class="btn btn-secondary" (click)="clear(searchBox)">Clear filters</button>
    </div>
  `,
  host: { class: 'block' },
})
export class CheatSheetFilters {
  /** The search text (two-way). */
  readonly query = model('');
  /** The selected area, or 'all' (two-way). */
  readonly area = model<AreaFilter>('all');
  /** Rows matching the search text, per area: shown on each toggle. */
  readonly counts = input.required<ReadonlyMap<CheatSheetArea, number>>();
  /** Rows matching the search text in all areas. */
  readonly total = input.required<number>();

  protected readonly areas = CHEAT_SHEET_AREAS;
  protected readonly searchId = uniqueId('cheat-sheet-search');
  protected readonly hintId = uniqueId('cheat-sheet-search-hint');

  /** Toggle buttons toggle: pressing the selected area again goes back to all areas. */
  protected toggleArea(option: CheatSheetArea): void {
    this.area.update((current) => (current === option ? 'all' : option));
  }

  /** Resets both filters and puts the keyboard user back in the search box, ready to type. */
  protected clear(searchBox: HTMLInputElement): void {
    this.query.set('');
    this.area.set('all');
    searchBox.focus();
  }
}
