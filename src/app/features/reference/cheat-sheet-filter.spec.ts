import {
  countByArea,
  describeResults,
  filterCheatSheet,
  NO_FILTER,
  searchTerms,
} from './cheat-sheet-filter';
import { CHEAT_SHEET_AREAS, CHEAT_SHEET_ROWS, CheatSheetRow, LAB_LINKS } from './then-vs-now.data';

/** Plain unit tests: the filter logic is pure, so no TestBed is needed. */
const ROWS: readonly CheatSheetRow[] = [
  {
    id: 'a',
    area: 'Templates',
    thenCode: 'trackBy: trackById',
    nowCode: '@for (x of xs(); track x.id)',
    note: 'Track is required.',
    lab: '/control-flow',
  },
  {
    id: 'b',
    area: 'Routing',
    thenCode: 'canLoad: [AdminGuard]',
    nowCode: 'canMatch: [adminGuard]',
    note: 'CanLoad is deprecated.',
  },
  {
    id: 'c',
    area: 'Routing',
    thenCode: 'class AuthGuard implements CanActivate',
    nowCode: 'authGuard: CanActivateFn',
    note: 'Functions call inject().',
    lab: '/routing',
  },
];

const ids = (rows: readonly CheatSheetRow[]) => rows.map((row) => row.id);

describe('cheat sheet filtering', () => {
  it('splits a query into lower-case terms', () => {
    expect(searchTerms('  Inject   DEPRECATED ')).toEqual(['inject', 'deprecated']);
    expect(searchTerms('   ')).toEqual([]);
  });

  it('returns every row when there is no filter', () => {
    expect(ids(filterCheatSheet(ROWS, NO_FILTER))).toEqual(['a', 'b', 'c']);
  });

  it('matches any column, ignoring case', () => {
    expect(ids(filterCheatSheet(ROWS, { query: 'TRACKBY', area: 'all' }))).toEqual(['a']);
    expect(ids(filterCheatSheet(ROWS, { query: 'deprecated', area: 'all' }))).toEqual(['b']);
    expect(ids(filterCheatSheet(ROWS, { query: 'routing', area: 'all' }))).toEqual(['b', 'c']);
  });

  it('searches the lab link text too', () => {
    expect(ids(filterCheatSheet(ROWS, { query: LAB_LINKS['/control-flow'], area: 'all' }))).toEqual(['a']);
  });

  it('requires every term to match (AND), in any order', () => {
    expect(ids(filterCheatSheet(ROWS, { query: 'inject guard', area: 'all' }))).toEqual(['c']);
    expect(ids(filterCheatSheet(ROWS, { query: 'guard trackby', area: 'all' }))).toEqual([]);
  });

  it('combines the text and area filters', () => {
    expect(ids(filterCheatSheet(ROWS, { query: '', area: 'Routing' }))).toEqual(['b', 'c']);
    expect(ids(filterCheatSheet(ROWS, { query: 'deprecated', area: 'Routing' }))).toEqual(['b']);
    expect(ids(filterCheatSheet(ROWS, { query: 'deprecated', area: 'Templates' }))).toEqual([]);
  });

  it('counts rows per area', () => {
    const counts = countByArea(ROWS);
    expect(counts.get('Routing')).toBe(2);
    expect(counts.get('Templates')).toBe(1);
    expect(counts.has('Forms')).toBe(false);
  });

  it('describes the result for the live region', () => {
    expect(describeResults(3, 3, NO_FILTER)).toBe('Showing all 3 rows.');
    expect(describeResults(1, 3, { query: ' guard ', area: 'Routing' })).toBe(
      'Showing 1 of 3 rows matching “guard” in Routing.',
    );
    expect(describeResults(0, 3, { query: 'zzz', area: 'all' })).toBe(
      'No rows matching “zzz”. Try another search term or clear the filters.',
    );
  });
});

describe('cheat sheet data', () => {
  it('has unique ids', () => {
    const allIds = CHEAT_SHEET_ROWS.map((row) => row.id);
    expect(new Set(allIds).size).toBe(allIds.length);
  });

  it('covers every area with several rows, listed in area order', () => {
    const counts = countByArea(CHEAT_SHEET_ROWS);
    for (const area of CHEAT_SHEET_AREAS) {
      expect(counts.get(area) ?? 0, area).toBeGreaterThanOrEqual(3);
    }
    const areaOrder = CHEAT_SHEET_ROWS.map((row) => CHEAT_SHEET_AREAS.indexOf(row.area));
    expect(areaOrder).toEqual([...areaOrder].sort((a, b) => a - b));
  });

  it('fills in every column', () => {
    for (const row of CHEAT_SHEET_ROWS) {
      expect(row.thenCode.trim(), row.id).not.toBe('');
      expect(row.nowCode.trim(), row.id).not.toBe('');
      expect(row.note.trim(), row.id).not.toBe('');
    }
  });
});
