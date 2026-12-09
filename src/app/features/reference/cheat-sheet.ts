import { Component, computed, signal } from '@angular/core';
import {
  AreaFilter,
  CheatSheetFilter,
  countByArea,
  describeResults,
  filterCheatSheet,
} from './cheat-sheet-filter';
import { CheatSheetFilters } from './cheat-sheet-filters';
import { CheatSheetTable } from './cheat-sheet-table';
import { CHEAT_SHEET_ROWS } from './then-vs-now.data';

/**
 * The searchable cheat sheet: owns the filter state and derives everything else from it.
 *
 * Two writable signals hold what the user chose; every other value is a computed() that Angular
 * recalculates only when a signal it read has changed. THEN: the component kept `filteredRows`
 * and `statusText` fields in sync by hand in every (input) and (click) handler.
 */
@Component({
  selector: 'app-cheat-sheet',
  imports: [CheatSheetFilters, CheatSheetTable],
  template: `
    <app-cheat-sheet-filters
      [(query)]="query"
      [(area)]="area"
      [counts]="matchesPerArea()"
      [total]="searchMatches().length"
    />
    <!-- Polite live region: present from the first render, so screen readers announce each new count. -->
    <p role="status" class="mt-5 mb-3 text-sm font-medium text-slate-800">{{ status() }}</p>
    <app-cheat-sheet-table [rows]="visibleRows()" />
  `,
  host: { class: 'block' },
})
export class CheatSheet {
  private readonly rows = CHEAT_SHEET_ROWS;

  protected readonly query = signal('');
  protected readonly area = signal<AreaFilter>('all');

  private readonly filter = computed<CheatSheetFilter>(() => ({
    query: this.query(),
    area: this.area(),
  }));

  /** What the table shows: both filters applied. */
  protected readonly visibleRows = computed(() => filterCheatSheet(this.rows, this.filter()));

  /** The search text applied to every area, for the counts on the area toggles. */
  protected readonly searchMatches = computed(() =>
    filterCheatSheet(this.rows, { query: this.query(), area: 'all' }),
  );
  protected readonly matchesPerArea = computed(() => countByArea(this.searchMatches()));

  protected readonly status = computed(() =>
    describeResults(this.visibleRows().length, this.rows.length, this.filter()),
  );
}
