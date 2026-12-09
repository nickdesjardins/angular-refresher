import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MemoDemo } from './memo-demo';

describe('MemoDemo (computed is lazy and memoised)', () => {
  let fixture: ComponentFixture<MemoDemo>;
  let el: HTMLElement;

  const click = async (label: string) => {
    const button = Array.from(el.querySelectorAll('button')).find((candidate) =>
      candidate.textContent?.includes(label),
    );
    if (!button) {
      throw new Error(`No button labelled "${label}"`);
    }
    button.click();
    await fixture.whenStable();
  };
  /** The three <dd> values: times read, times computed, last value read. */
  const stats = () => Array.from(el.querySelectorAll('dd')).map((dd) => dd.textContent?.trim());

  beforeEach(async () => {
    fixture = TestBed.createComponent(MemoDemo);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('never computes before the first read (lazy)', () => {
    expect(stats()).toEqual(['0', '0', '–']);
  });

  it('computes once for several reads, then serves the cache', async () => {
    await click('Read lineTotal()');
    expect(stats()).toEqual(['3', '1', '30']);

    await click('Read lineTotal()');
    expect(stats()).toEqual(['6', '1', '30']);
  });

  it('does not recompute after a change to a signal it never read', async () => {
    await click('Read lineTotal()');
    await click('Change note');
    await click('Read lineTotal()');

    expect(stats()).toEqual(['6', '1', '30']);
  });

  it('recomputes after a dependency changes, but only once something reads it', async () => {
    await click('Read lineTotal()');
    await click('Change quantity');
    expect(stats()).toEqual(['3', '1', '30']);

    await click('Read lineTotal()');
    expect(stats()).toEqual(['6', '2', '45']);
  });

  it('ignores set() with an equal value', async () => {
    await click('Read lineTotal()');
    await click('Set quantity to 2 again');
    await click('Read lineTotal()');

    expect(stats()).toEqual(['6', '1', '30']);
    expect(el.querySelector('[role="status"]')?.textContent).toContain('0 computations');
  });
});
