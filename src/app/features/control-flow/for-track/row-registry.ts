import { Service, signal, untracked } from '@angular/core';

/** Which of the two @for blocks a row belongs to. */
export type TrackStrategy = 'id' | 'index';

/** What a row component learns about itself when it is created. */
export interface RowStamp {
  /** 1, 2, 3... per list, in creation order. */
  readonly instance: number;
  /** The list version ("render N") that was current when the component was created. */
  readonly render: number;
}

export interface RowCounts {
  readonly created: number;
  readonly destroyed: number;
}

/**
 * Bookkeeping shared by the @for demo and its row components.
 *
 * `@Service({ autoProvided: false })` means "not a root singleton": TrackCompare lists it in its
 * `providers`, so each demo instance (and each test fixture) gets a fresh registry that starts
 * counting at 1. That also keeps the numbers identical on the server and in the browser, which
 * hydration needs. A module-level counter would keep counting across fixtures and page visits.
 *
 * The creation/destruction counters are deliberately plain numbers, not signals: rows register
 * while Angular is rendering, and writing signals that a template has already read during the same
 * render pass is the kind of feedback loop signals are meant to avoid. The demo reads the counters
 * after rendering, in `afterNextRender`.
 */
@Service({ autoProvided: false })
export class RowRegistry {
  private readonly _render = signal(0);
  /** Incremented by the demo every time the list changes. */
  readonly render = this._render.asReadonly();

  private readonly created: Record<TrackStrategy, number> = { id: 0, index: 0 };
  private readonly destroyed: Record<TrackStrategy, number> = { id: 0, index: 0 };

  nextRender(): void {
    this._render.update((n) => n + 1);
  }

  /** Called once by each row component when it is created. */
  register(strategy: TrackStrategy): RowStamp {
    this.created[strategy] += 1;
    // untracked(): reading the render number here must never make the caller depend on it.
    return { instance: this.created[strategy], render: untracked(this._render) };
  }

  /** Called by each row component when Angular destroys it. */
  release(strategy: TrackStrategy): void {
    this.destroyed[strategy] += 1;
  }

  counts(strategy: TrackStrategy): RowCounts {
    return { created: this.created[strategy], destroyed: this.destroyed[strategy] };
  }
}
