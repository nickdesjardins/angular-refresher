/** One row of the @for demo. `id` is the stable identity that `track fruit.id` uses. */
export interface Fruit {
  readonly id: number;
  readonly name: string;
  /** Tailwind background class for the decorative colour swatch. */
  readonly swatch: string;
}

/** Every fruit the demo can show. The first five form the initial list. */
export const FRUITS: readonly Fruit[] = [
  { id: 1, name: 'Apple', swatch: 'bg-red-600' },
  { id: 2, name: 'Banana', swatch: 'bg-yellow-400' },
  { id: 3, name: 'Cherry', swatch: 'bg-rose-800' },
  { id: 4, name: 'Date', swatch: 'bg-amber-800' },
  { id: 5, name: 'Elderberry', swatch: 'bg-indigo-800' },
  { id: 6, name: 'Fig', swatch: 'bg-purple-700' },
  { id: 7, name: 'Grape', swatch: 'bg-violet-500' },
  { id: 8, name: 'Kiwi', swatch: 'bg-lime-600' },
  { id: 9, name: 'Lemon', swatch: 'bg-yellow-300' },
  { id: 10, name: 'Mango', swatch: 'bg-orange-500' },
  { id: 11, name: 'Nectarine', swatch: 'bg-orange-700' },
  { id: 12, name: 'Orange', swatch: 'bg-orange-400' },
  { id: 13, name: 'Papaya', swatch: 'bg-amber-500' },
];

export const INITIAL_FRUITS: readonly Fruit[] = FRUITS.slice(0, 5);

/** Keeps the two lists short enough to compare at a glance. */
export const MAX_FRUITS = 8;

/*
 * Pure list operations: each returns a NEW array (signals compare by reference, and @for diffs the
 * old array against the new one), and none of them depends on Angular, so they are trivial to test.
 */

/** Fisher-Yates shuffle that never returns the original order, so every click visibly reorders. */
export function shuffled<T>(list: readonly T[], random: () => number = Math.random): readonly T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  const unchanged = copy.every((item, i) => item === list[i]);
  return unchanged && copy.length > 1 ? [...copy.slice(1), copy[0]] : copy;
}

export function reversed<T>(list: readonly T[]): readonly T[] {
  return [...list].reverse();
}

/** The next fruit to insert: the first catalogue entry not in the list, starting after the initial five. */
export function nextFruit(list: readonly Fruit[]): Fruit | undefined {
  const inList = new Set(list.map((fruit) => fruit.id));
  const candidates = [...FRUITS.slice(INITIAL_FRUITS.length), ...INITIAL_FRUITS];
  return candidates.find((fruit) => !inList.has(fruit.id));
}
