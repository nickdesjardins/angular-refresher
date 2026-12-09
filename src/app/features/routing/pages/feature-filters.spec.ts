import { toFeatureCategory, toFeatureSort, toSearchText } from './feature-filters';

/** Query params can hold anything, so each input transform turns raw text into a valid value. */
describe('feature filter transforms', () => {
  it('toSearchText trims, and treats a missing ?q= as empty', () => {
    expect(toSearchText('  signal ')).toBe('signal');
    expect(toSearchText(undefined)).toBe('');
  });

  it('toFeatureCategory matches case-insensitively and drops unknown values', () => {
    expect(toFeatureCategory('forms')).toBe('Forms');
    expect(toFeatureCategory('HTTP')).toBe('HTTP');
    expect(toFeatureCategory('cooking')).toBeUndefined();
    expect(toFeatureCategory(undefined)).toBeUndefined();
  });

  it('toFeatureSort falls back to "name"', () => {
    expect(toFeatureSort('version')).toBe('version');
    expect(toFeatureSort('popularity')).toBe('name');
    expect(toFeatureSort(undefined)).toBe('name');
  });
});
