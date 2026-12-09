import { afterNextRender, Component, inject, Injector, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';
import { Fruit, INITIAL_FRUITS, MAX_FRUITS, nextFruit, reversed, shuffled } from './fruit-list';
import { RowCounts, RowRegistry, TrackStrategy } from './row-registry';
import { TrackedRow } from './tracked-row';

function delta(before: RowCounts, after: RowCounts): string {
  return `${after.created - before.created} created, ${after.destroyed - before.destroyed} destroyed`;
}

/**
 * The @for demo: one `fruits` signal rendered by two @for blocks that differ ONLY in their track
 * expression. `track` cannot be passed in as an input (it is compiled into the template), so the two
 * loops are written out side by side, which also makes the difference easy to spot.
 *
 * Every operation creates a new array (immutable update). @for diffs the old array against the new
 * one using the track key, and decides per row whether to keep, move, re-bind, create or destroy
 * the row's view, including the <app-tracked-row> component inside it.
 */
@Component({
  selector: 'app-track-compare',
  imports: [TrackedRow],
  // A fresh RowRegistry per demo instance: instance numbers start at 1 for each list.
  providers: [RowRegistry],
  template: `
    <div class="panel space-y-5">
      <div>
        <h3 class="text-lg font-semibold text-slate-900">Same data, two track expressions</h3>
        <p class="mt-1 leading-relaxed text-slate-700">
          Both lists render the same signal with the same row component; only the
          <code class="code-inline">track</code> expression differs. Star a fruit in each list, then
          reverse or shuffle.
        </p>
      </div>

      <div role="group" aria-label="Change the list" class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-secondary" (click)="shuffle()">Shuffle</button>
        <button type="button" class="btn btn-secondary" (click)="reverse()">Reverse</button>
        <button type="button" class="btn btn-secondary" (click)="insert()">Insert at top</button>
        <button type="button" class="btn btn-secondary" (click)="removeFirst()">Remove first</button>
        <button type="button" class="btn btn-secondary" (click)="reset()">Reset</button>
      </div>

      <div class="rounded-lg bg-slate-100 px-4 py-3 text-sm text-slate-800">
        <p class="font-semibold">Render {{ render() }}</p>
        <p role="status" class="mt-0.5">{{ status() }}</p>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="min-w-0">
          <h4 [id]="byIdHeadingId" class="font-semibold text-slate-900">
            <code class="code-inline">track fruit.id</code>
          </h4>
          <p class="mt-1 text-sm text-slate-700">Each instance follows its fruit: moved, never re-bound.</p>
          <ol
            [attr.aria-labelledby]="byIdHeadingId"
            class="mt-3 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-300"
          >
            @for (
              fruit of fruits();
              track fruit.id;
              let i = $index, count = $count, first = $first, last = $last, even = $even, odd = $odd
            ) {
              <li class="flex items-center gap-3 px-3 py-2" [class.bg-white]="even" [class.bg-slate-50]="odd">
                <span aria-hidden="true" class="w-10 shrink-0 font-mono text-xs leading-tight text-slate-600">
                  {{ i + 1 }}/{{ count }}
                  @if (first) {
                    <span class="block font-sans font-semibold text-violet-800">first</span>
                  }
                  @if (last) {
                    <span class="block font-sans font-semibold text-violet-800">last</span>
                  }
                </span>
                <app-tracked-row [item]="fruit" strategy="id" />
              </li>
            } @empty {
              <li class="px-3 py-6 text-center text-sm text-slate-600">
                &#64;empty: no fruit left. Insert one or reset.
              </li>
            }
          </ol>
        </div>

        <div class="min-w-0">
          <h4 [id]="byIndexHeadingId" class="font-semibold text-slate-900">
            <code class="code-inline">track $index</code>
          </h4>
          <p class="mt-1 text-sm text-slate-700">Each instance stays at its position and gets re-bound.</p>
          <ol
            [attr.aria-labelledby]="byIndexHeadingId"
            class="mt-3 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-300"
          >
            @for (
              fruit of fruits();
              track $index;
              let i = $index, count = $count, first = $first, last = $last, even = $even, odd = $odd
            ) {
              <li class="flex items-center gap-3 px-3 py-2" [class.bg-white]="even" [class.bg-slate-50]="odd">
                <span aria-hidden="true" class="w-10 shrink-0 font-mono text-xs leading-tight text-slate-600">
                  {{ i + 1 }}/{{ count }}
                  @if (first) {
                    <span class="block font-sans font-semibold text-violet-800">first</span>
                  }
                  @if (last) {
                    <span class="block font-sans font-semibold text-violet-800">last</span>
                  }
                </span>
                <app-tracked-row [item]="fruit" strategy="index" />
              </li>
            } @empty {
              <li class="px-3 py-6 text-center text-sm text-slate-600">
                &#64;empty: no fruit left. Insert one or reset.
              </li>
            }
          </ol>
        </div>
      </div>

      <ul class="space-y-1 text-sm text-slate-700">
        <li>
          <span class="rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-900">new</span>
          the component was created by the latest change.
        </li>
        <li>
          <span class="font-semibold text-amber-800">re-bound (was …)</span>: Angular kept this component
          and handed it a different fruit through its input.
        </li>
        <li>
          <span aria-hidden="true" class="text-amber-700">★</span> The star is a signal inside the row
          component: it belongs to the component instance, not to the fruit.
        </li>
      </ul>
    </div>
  `,
  host: { class: 'block' },
})
export class TrackCompare {
  private readonly registry = inject(RowRegistry);
  private readonly injector = inject(Injector);

  protected readonly fruits = signal<readonly Fruit[]>(INITIAL_FRUITS);
  protected readonly render = this.registry.render;
  protected readonly status = signal('No changes yet: use the buttons above.');

  protected readonly byIdHeadingId = uniqueId('track-by-id');
  protected readonly byIndexHeadingId = uniqueId('track-by-index');

  protected shuffle(): void {
    if (this.fruits().length < 2) {
      this.status.set('Shuffle needs at least two fruits.');
      return;
    }
    this.apply('Shuffled.', shuffled(this.fruits()));
  }

  protected reverse(): void {
    if (this.fruits().length < 2) {
      this.status.set('Reverse needs at least two fruits.');
      return;
    }
    this.apply('Reversed.', reversed(this.fruits()));
  }

  protected insert(): void {
    const fruit = nextFruit(this.fruits());
    if (!fruit || this.fruits().length >= MAX_FRUITS) {
      this.status.set(`The list is full (${MAX_FRUITS} fruits). Remove one first.`);
      return;
    }
    this.apply(`Inserted ${fruit.name} at the top.`, [fruit, ...this.fruits()]);
  }

  protected removeFirst(): void {
    const [first, ...rest] = this.fruits();
    if (!first) {
      this.status.set('Nothing to remove: the list is empty.');
      return;
    }
    this.apply(`Removed ${first.name}.`, rest);
  }

  protected reset(): void {
    this.apply('Reset to the initial five fruits.', INITIAL_FRUITS);
  }

  /**
   * Applies a new list, then reports how many row components each @for created and destroyed.
   * The counts are read in afterNextRender, i.e. after Angular has updated the DOM, which is when
   * the rows have actually been created or destroyed.
   */
  private apply(action: string, next: readonly Fruit[]): void {
    const before = this.snapshot();
    this.fruits.set(next);
    this.registry.nextRender();
    afterNextRender(
      () => {
        const after = this.snapshot();
        this.status.set(
          `${action} track fruit.id: ${delta(before.id, after.id)}. ` +
            `track $index: ${delta(before.index, after.index)}.`,
        );
      },
      { injector: this.injector },
    );
  }

  private snapshot(): Record<TrackStrategy, RowCounts> {
    return { id: this.registry.counts('id'), index: this.registry.counts('index') };
  }
}
