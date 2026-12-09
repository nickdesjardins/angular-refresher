import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { Fruit } from './fruit-list';
import { RowRegistry, RowStamp, TrackStrategy } from './row-registry';

/**
 * One row of the @for demo. The row is a component on purpose: a component INSTANCE is what @for
 * keeps, moves, re-binds or destroys, and this one makes its identity visible.
 *
 * - "component #N" and "created on render R" are fixed when the instance is created.
 * - "re-bound" appears when Angular kept this instance but gave it a different fruit
 *   (what `track $index` does after a reorder).
 * - The star is local component state (a signal). It belongs to the instance, not to the fruit, so
 *   it follows the fruit only when the instance does (`track fruit.id`).
 */
@Component({
  selector: 'app-tracked-row',
  template: `
    <span aria-hidden="true" class="size-3 shrink-0 rounded-full" [class]="item().swatch"></span>
    <span class="min-w-0 flex-1">
      <span class="block font-medium text-slate-900">{{ item().name }}</span>
      <span class="block text-xs text-slate-600">
        component #{{ stamp.instance }}, created on render {{ stamp.render }}
        @if (bornAs !== item().name) {
          <span class="font-semibold text-amber-800">· re-bound (was {{ bornAs }})</span>
        }
      </span>
    </span>
    @if (isNew()) {
      <span class="shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-900">new</span>
    }
    <button
      type="button"
      class="grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-lg leading-none hover:bg-slate-200"
      [class.text-amber-700]="starred()"
      [class.text-slate-600]="!starred()"
      [attr.aria-pressed]="starred()"
      (click)="starred.set(!starred())"
    >
      <span aria-hidden="true">{{ starred() ? '★' : '☆' }}</span>
      <span class="sr-only">Star {{ item().name }}</span>
    </button>
  `,
  host: { class: 'flex min-w-0 flex-1 items-center gap-3' },
})
export class TrackedRow implements OnInit {
  readonly item = input.required<Fruit>();
  readonly strategy = input.required<TrackStrategy>();

  private readonly registry = inject(RowRegistry);

  /**
   * Set once in ngOnInit and never changed, so plain fields are enough (no signal needed).
   * Why ngOnInit and not the constructor? Signal inputs are not set yet while the constructor
   * runs; ngOnInit still runs once, after the first input values arrive.
   */
  protected stamp: RowStamp = { instance: 0, render: 0 };
  protected bornAs = '';

  protected readonly starred = signal(false);

  /** Highlights instances created by the latest list change (none are "new" on the first render). */
  protected readonly isNew = computed(() => {
    const render = this.registry.render();
    return render > 0 && render === this.stamp.render;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.registry.release(this.strategy()));
  }

  ngOnInit(): void {
    this.stamp = this.registry.register(this.strategy());
    this.bornAs = this.item().name;
  }
}
