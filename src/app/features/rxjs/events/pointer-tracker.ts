import { afterNextRender, Component, computed, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { asyncScheduler, filter, finalize, fromEvent, map, merge, scan, tap, throttleTime } from 'rxjs';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { uniqueId } from '../../../shared/utils/unique-id';

export const THROTTLE_MS = 100;

/** Percent of the pad per arrow-key press. */
export const KEY_STEP = 5;

const KEY_DELTAS = new Map<string, readonly [dx: number, dy: number]>([
  ['ArrowLeft', [-KEY_STEP, 0]],
  ['ArrowRight', [KEY_STEP, 0]],
  ['ArrowUp', [0, -KEY_STEP]],
  ['ArrowDown', [0, KEY_STEP]],
]);

/** What each event means, so ONE reducer (scan) can handle both event sources. */
type TrackerAction =
  | { readonly kind: 'move-to'; readonly x: number; readonly y: number }
  | { readonly kind: 'nudge'; readonly dx: number; readonly dy: number };

interface TrackerState {
  /** Marker position in percent of the pad (0–100), so it doesn't depend on the pad's size. */
  readonly x: number;
  readonly y: number;
  /** Pointer positions that got through throttleTime(). */
  readonly pointerUpdates: number;
  /** Which stream produced this state: only arrow-key moves are announced to screen readers. */
  readonly movedBy: 'pointer' | 'keyboard' | null;
}

const INITIAL_STATE: TrackerState = { x: 50, y: 50, pointerUpdates: 0, movedBy: null };

const clamp = (value: number) => Math.min(100, Math.max(0, value));

/** A pure reducer: the same idea as Array.reduce(), applied to values arriving over time. */
function reduce(state: TrackerState, action: TrackerAction): TrackerState {
  switch (action.kind) {
    case 'move-to':
      return {
        x: clamp(action.x),
        y: clamp(action.y),
        pointerUpdates: state.pointerUpdates + 1,
        movedBy: 'pointer',
      };
    case 'nudge':
      return { ...state, x: clamp(state.x + action.dx), y: clamp(state.y + action.dy), movedBy: 'keyboard' };
  }
}

function toPercent(event: PointerEvent, pad: HTMLElement): { x: number; y: number } {
  const rect = pad.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / (rect.width || 1)) * 100,
    y: ((event.clientY - rect.top) / (rect.height || 1)) * 100,
  };
}

/**
 * Two DOM event streams merged into one state, with no template event bindings:
 * `fromEvent()` on the element from `viewChild()`, `throttleTime()` for the chatty pointer,
 * `scan()` to fold both into a position, and `takeUntilDestroyed(destroyRef)` for cleanup.
 */
@Component({
  selector: 'app-pointer-tracker',
  template: `
    <p class="field-label" [id]="labelId">Pointer pad</p>
    <!--
      role="application": the pad handles the arrow keys itself, so screen readers should pass
      them through instead of using them to read the page.
    -->
    <div
      #pad
      role="application"
      tabindex="0"
      class="relative mt-1 h-48 touch-none overflow-hidden rounded-lg border border-slate-500 bg-slate-50 select-none"
      [attr.aria-labelledby]="labelId"
      [attr.aria-describedby]="hintId"
    >
      <span
        aria-hidden="true"
        class="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-700 ring-4 ring-violet-200"
        [style.left.%]="state().x"
        [style.top.%]="state().y"
      ></span>
    </div>
    <p class="field-hint" [id]="hintId">
      Move the pointer over the pad, or focus it and press the arrow keys ({{ keyStep }}% per press).
    </p>
    <!-- Polite live region, in the DOM from the start: it tells screen-reader users where the arrow keys moved the marker. -->
    <p class="sr-only" role="status">{{ keyAnnouncement() }}</p>

    <dl class="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
      <div class="rounded-md bg-slate-50 p-2">
        <dt class="text-slate-700">Position</dt>
        <dd class="font-mono font-semibold text-slate-900">{{ position() }}</dd>
      </div>
      <div class="rounded-md bg-slate-50 p-2">
        <dt class="text-slate-700">pointermove events fired</dt>
        <dd class="font-mono font-semibold text-slate-900">{{ rawMoves() }}</dd>
      </div>
      <div class="rounded-md bg-slate-50 p-2">
        <dt class="text-slate-700">Let through by throttleTime({{ throttleMs }})</dt>
        <dd class="font-mono font-semibold text-slate-900">{{ state().pointerUpdates }}</dd>
      </div>
    </dl>
  `,
  host: { class: 'block' },
})
export class PointerTracker {
  private readonly log = inject(ActivityLog);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pad = viewChild.required<ElementRef<HTMLElement>>('pad');

  protected readonly labelId = uniqueId('pointer-pad-label');
  protected readonly hintId = uniqueId('pointer-pad-hint');
  protected readonly keyStep = KEY_STEP;
  protected readonly throttleMs = THROTTLE_MS;

  protected readonly state = signal(INITIAL_STATE);
  protected readonly rawMoves = signal(0);
  protected readonly position = computed(() => `${Math.round(this.state().x)}% × ${Math.round(this.state().y)}%`);

  /**
   * Filled after arrow-key moves only. Pointer users see the marker, and announcing pointer moves
   * (up to 10 a second) would drown a screen reader.
   */
  protected readonly keyAnnouncement = computed(() => {
    const { x, y, movedBy } = this.state();
    return movedBy === 'keyboard'
      ? `Marker at ${Math.round(x)}% from the left, ${Math.round(y)}% from the top.`
      : '';
  });

  constructor() {
    // fromEvent() needs the real DOM element, which exists once the view has rendered.
    afterNextRender(() => this.listen(this.pad().nativeElement));
  }

  private listen(pad: HTMLElement): void {
    // Counted in a plain variable, not a signal: writing a signal 60+ times a second would
    // re-render that often. In a zoneless app a listener added by fromEvent() doesn't trigger
    // change detection; only the throttled signal write below does.
    let rawMoves = 0;

    const moves$ = fromEvent<PointerEvent>(pad, 'pointermove').pipe(
      tap(() => rawMoves++),
      // leading + trailing: react at once, then at most every 100 ms, and never miss the final position.
      throttleTime(THROTTLE_MS, asyncScheduler, { leading: true, trailing: true }),
      map((event): TrackerAction => ({ kind: 'move-to', ...toPercent(event, pad) })),
    );

    const nudges$ = fromEvent<KeyboardEvent>(pad, 'keydown').pipe(
      filter((event) => KEY_DELTAS.has(event.key)),
      tap((event) => event.preventDefault()), // stop the arrow keys from scrolling the page
      map((event): TrackerAction => {
        const [dx, dy] = KEY_DELTAS.get(event.key) ?? [0, 0];
        return { kind: 'nudge', dx, dy };
      }),
    );

    merge(moves$, nudges$)
      .pipe(
        scan(reduce, INITIAL_STATE),
        // finalize() runs on unsubscribe too, so this logs when the component is destroyed.
        finalize(() =>
          this.log.add(
            'rxjs',
            'Pointer tracker destroyed: takeUntilDestroyed() ended the stream and fromEvent() removed its listeners',
          ),
        ),
        // This callback runs outside the injection context (it's not the constructor), so
        // takeUntilDestroyed() can't find the DestroyRef by itself: pass the one injected above.
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((state) => {
        this.state.set(state);
        this.rawMoves.set(rawMoves);
      });
  }
}
