import { CheatSheetArea, CheatSheetRow, LAB_LINKS } from './then-vs-now.data';

/** The area filter: one area, or every area. */
export type AreaFilter = CheatSheetArea | 'all';

export interface CheatSheetFilter {
  readonly query: string;
  readonly area: AreaFilter;
}

export const NO_FILTER: CheatSheetFilter = { query: '', area: 'all' };

/**
 * Splits a search query into lower-case terms: "  Inject  DEPRECATED " → ['inject', 'deprecated'].
 */
export function searchTerms(query: string): string[] {
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 0);
}

/** Everything a search looks at for one row: area, both code columns, the note and the lab. */
function searchableText(row: CheatSheetRow): string {
  const lab = row.lab ? LAB_LINKS[row.lab] : '';
  return [row.area, row.thenCode, row.nowCode, row.note, lab].join('\n').toLowerCase();
}

/**
 * The rows in the selected area that contain EVERY search term, in any column, ignoring case.
 *
 * A pure function (no Angular, no signals): the component wraps it in computed(), and
 * cheat-sheet-filter.spec.ts tests it without TestBed.
 */
export function filterCheatSheet(
  rows: readonly CheatSheetRow[],
  filter: CheatSheetFilter,
): readonly CheatSheetRow[] {
  const terms = searchTerms(filter.query);
  return rows.filter((row) => {
    if (filter.area !== 'all' && row.area !== filter.area) {
      return false;
    }
    const text = searchableText(row);
    return terms.every((term) => text.includes(term));
  });
}

/** How many of the given rows belong to each area (areas without rows are absent). */
export function countByArea(rows: readonly CheatSheetRow[]): ReadonlyMap<CheatSheetArea, number> {
  const counts = new Map<CheatSheetArea, number>();
  for (const row of rows) {
    counts.set(row.area, (counts.get(row.area) ?? 0) + 1);
  }
  return counts;
}

/** The sentence announced in the polite live region after every filter change. */
export function describeResults(visible: number, total: number, filter: CheatSheetFilter): string {
  const query = filter.query.trim();
  if (query === '' && filter.area === 'all') {
    return `Showing all ${total} rows.`;
  }
  const scope = [query ? `matching “${query}”` : '', filter.area === 'all' ? '' : `in ${filter.area}`]
    .filter((part) => part !== '')
    .join(' ');
  if (visible === 0) {
    return `No rows ${scope}. Try another search term or clear the filters.`;
  }
  return `Showing ${visible} of ${total} rows ${scope}.`;
}
