import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FRUITS, INITIAL_FRUITS, nextFruit, reversed, shuffled } from './fruit-list';
import { TrackCompare } from './track-compare';

interface RowView {
  readonly name: string;
  readonly instance: number;
  readonly starred: boolean;
}

/** Reads one list (0 = `track fruit.id`, 1 = `track $index`) the way a user sees it. */
function readList(el: HTMLElement, list: 0 | 1): RowView[] {
  const ol = el.querySelectorAll('ol')[list];
  return Array.from(ol.querySelectorAll('app-tracked-row')).map((row) => {
    const star = row.querySelector('button');
    return {
      // The star button is named "Star <fruit>", which doubles as a robust way to read the name.
      name: star?.textContent?.replace('Star', '').replace(/[★☆]/g, '').trim() ?? '',
      instance: Number(/component #(\d+)/.exec(row.textContent ?? '')?.[1]),
      starred: star?.getAttribute('aria-pressed') === 'true',
    };
  });
}

const label = (rows: RowView[]) => rows.map((row) => `${row.name}#${row.instance}`);
const instanceByName = (rows: RowView[]) => Object.fromEntries(rows.map((row) => [row.name, row.instance]));

describe('TrackCompare (@for with track)', () => {
  let fixture: ComponentFixture<TrackCompare>;
  let el: HTMLElement;

  async function press(text: string): Promise<void> {
    const button = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
    expect(button, `button "${text}"`).toBeDefined();
    button?.click();
    await fixture.whenStable();
  }

  const status = () => el.querySelector('[role="status"]')?.textContent ?? '';

  beforeEach(async () => {
    fixture = TestBed.createComponent(TrackCompare);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  afterEach(() => vi.restoreAllMocks());

  it('starts with components #1 to #5 in both lists', () => {
    const expected = ['Apple#1', 'Banana#2', 'Cherry#3', 'Date#4', 'Elderberry#5'];
    expect(label(readList(el, 0))).toEqual(expected);
    expect(label(readList(el, 1))).toEqual(expected);
  });

  it('after a reorder, track fruit.id keeps every fruit on its component; track $index does not', async () => {
    const before = { byId: instanceByName(readList(el, 0)), byIndex: instanceByName(readList(el, 1)) };

    await press('Reverse');

    const byId = readList(el, 0);
    const byIndex = readList(el, 1);
    const reversedNames = ['Elderberry', 'Date', 'Cherry', 'Banana', 'Apple'];
    expect(byId.map((row) => row.name)).toEqual(reversedNames);
    expect(byIndex.map((row) => row.name)).toEqual(reversedNames);

    // By id: the component instances moved together with their fruit.
    expect(instanceByName(byId)).toEqual(before.byId);
    // By $index: the instances stayed where they were and received different fruits.
    expect(byIndex.map((row) => row.instance)).toEqual([1, 2, 3, 4, 5]);
    expect(instanceByName(byIndex)).not.toEqual(before.byIndex);
    expect(el.querySelectorAll('ol')[1].textContent).toContain('re-bound (was Apple)');

    // Nothing was created or destroyed by either loop: a reorder only moves or re-binds.
    expect(status()).toContain('track fruit.id: 0 created, 0 destroyed');
    expect(status()).toContain('track $index: 0 created, 0 destroyed');
  });

  it('keeps a shuffled fruit on the same component when tracking by id', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.3);
    const before = instanceByName(readList(el, 0));

    await press('Shuffle');

    const after = readList(el, 0);
    expect(after.map((row) => row.name)).not.toEqual(INITIAL_FRUITS.map((f) => f.name));
    expect(instanceByName(after)).toEqual(before);
  });

  it('local component state follows the fruit only when tracking by id', async () => {
    for (const list of [0, 1]) {
      const appleStar = Array.from(el.querySelectorAll('ol')[list].querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Star Apple'),
      );
      appleStar?.click();
    }
    await fixture.whenStable();

    await press('Reverse');

    const starredById = readList(el, 0).filter((row) => row.starred);
    const starredByIndex = readList(el, 1).filter((row) => row.starred);
    expect(starredById.map((row) => row.name)).toEqual(['Apple']);
    // The star stayed on the first component, which now shows a different fruit.
    expect(starredByIndex.map((row) => row.name)).toEqual(['Elderberry']);
  });

  it('inserting at the top creates the new component at the top by id, at the bottom by $index', async () => {
    await press('Insert at top');

    expect(label(readList(el, 0))).toEqual(['Fig#6', 'Apple#1', 'Banana#2', 'Cherry#3', 'Date#4', 'Elderberry#5']);
    expect(label(readList(el, 1))).toEqual(['Fig#1', 'Apple#2', 'Banana#3', 'Cherry#4', 'Date#5', 'Elderberry#6']);
    expect(status()).toContain('Inserted Fig at the top.');
    expect(status()).toContain('track fruit.id: 1 created, 0 destroyed');
    expect(status()).toContain('track $index: 1 created, 0 destroyed');
  });

  it('removing the first fruit destroys its own component by id, but the last component by $index', async () => {
    await press('Remove first');

    expect(label(readList(el, 0))).toEqual(['Banana#2', 'Cherry#3', 'Date#4', 'Elderberry#5']);
    expect(label(readList(el, 1))).toEqual(['Banana#1', 'Cherry#2', 'Date#3', 'Elderberry#4']);
    expect(status()).toContain('track fruit.id: 0 created, 1 destroyed');
    expect(status()).toContain('track $index: 0 created, 1 destroyed');
  });

  it('renders @empty when the list is empty and explains no-op actions', async () => {
    for (let i = 0; i < INITIAL_FRUITS.length; i++) {
      await press('Remove first');
    }
    const lists = el.querySelectorAll('ol');
    expect(lists[0].textContent).toContain('@empty');
    expect(lists[1].textContent).toContain('@empty');

    await press('Remove first');
    expect(status()).toContain('Nothing to remove');

    await press('Reset');
    expect(readList(el, 0).map((row) => row.name)).toEqual(INITIAL_FRUITS.map((f) => f.name));
  });

  it('exposes the contextual variables: position/count and first/last markers', () => {
    const firstRow = el.querySelectorAll('ol')[0].querySelector('li');
    const rows = el.querySelectorAll('ol')[0].querySelectorAll('li');
    expect(firstRow?.textContent).toContain('1/5');
    expect(firstRow?.textContent).toContain('first');
    expect(rows[rows.length - 1].textContent).toContain('last');
  });
});

describe('fruit-list operations (pure functions)', () => {
  it('shuffled() returns a new order with the same items, never the original order', () => {
    const list = INITIAL_FRUITS;
    for (const value of [0, 0.25, 0.5, 0.75, 0.999]) {
      const result = shuffled(list, () => value);
      expect(result).not.toBe(list);
      expect([...result].sort((a, b) => a.id - b.id)).toEqual([...list]);
      expect(result).not.toEqual(list);
    }
  });

  it('reversed() returns a reversed copy', () => {
    const result = reversed(INITIAL_FRUITS);
    expect(result).not.toBe(INITIAL_FRUITS);
    expect(result[0]).toBe(INITIAL_FRUITS[INITIAL_FRUITS.length - 1]);
  });

  it('nextFruit() picks the first fruit that is not in the list, starting after the initial five', () => {
    expect(nextFruit(INITIAL_FRUITS)?.name).toBe('Fig');
    expect(nextFruit([FRUITS[5], ...INITIAL_FRUITS])?.name).toBe('Grape');
    expect(nextFruit(INITIAL_FRUITS.slice(1))?.name).toBe('Fig');
    expect(nextFruit(FRUITS)).toBeUndefined();
  });
});
