import {
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { uniqueId } from '../../../shared/utils/unique-id';
import { RichText } from '../../../shared/ui/rich-text';

export type ProbeMode = 'plain' | 'signal' | 'mark-for-check';

/** How long the demo timer waits before its callback runs. */
export const PROBE_DELAY_MS = 1000;

const PROBES: Record<ProbeMode, { readonly title: string; readonly description: string }> = {
  plain: {
    title: 'Plain field',
    description: 'The callback runs `this.fieldCount++`. Nothing notifies Angular.',
  },
  signal: {
    title: 'Signal',
    description: 'The callback runs `this.signalCount.update((n) => n + 1)`, a signal the template reads.',
  },
  'mark-for-check': {
    title: 'Plain field + markForCheck()',
    description: 'The callback runs `this.fieldCount++`, then `this.cdr.markForCheck()`.',
  },
};

/**
 * Proof that zoneless change detection only re-renders a view when something tells it to.
 *
 * Every mode starts the same `setTimeout` from a click; only the way the callback stores its result
 * differs. Each probe is its own component, so each has its own view: a signal write in one card
 * cannot accidentally refresh another card (a refresh re-reads every binding of the view,
 * including plain fields, which would spoil the experiment).
 *
 * Why start timers from a click? The page is prerendered: anything started while the component is
 * created would also run during prerendering, and a click only ever happens in the browser.
 */
@Component({
  selector: 'app-timer-probe',
  imports: [RichText],
  template: `
    <div class="panel flex h-full flex-col">
      <h4 [id]="headingId" class="font-semibold text-slate-900">{{ probe().title }}</h4>
      <p class="mt-1 text-sm text-slate-700"><app-rich-text [text]="probe().description" /></p>

      <output class="mt-4 block text-4xl font-bold text-slate-900 tabular-nums" [attr.aria-labelledby]="headingId">
        <span class="sr-only">{{ probe().title }}: count shown on screen is </span>
        @if (mode() === 'signal') {
          {{ signalCount() }}
        } @else {
          {{ fieldCount }}
        }
      </output>
      <p class="mt-1 text-sm text-slate-700">{{ mode() === 'signal' ? signalStatus() : fieldStatus }}</p>

      <div class="mt-auto flex flex-wrap gap-2 pt-4">
        <button type="button" class="btn btn-primary" (click)="start()">Start 1-second timer</button>
        @if (mode() === 'plain') {
          <button type="button" class="btn btn-secondary" (click)="refresh()">Refresh this card</button>
        }
      </div>
    </div>
  `,
  host: { class: 'block h-full' },
})
export class TimerProbe {
  readonly mode = input.required<ProbeMode>();

  private readonly log = inject(ActivityLog);
  private readonly cdr = inject(ChangeDetectorRef);

  // Deliberately NOT signals: these are the "Angular can't see it" side of the experiment.
  protected fieldCount = 0;
  protected fieldStatus = 'Press Start, then watch this number and the log.';

  protected readonly signalCount = signal(0);
  protected readonly signalStatus = signal('Press Start, then watch this number and the log.');

  protected readonly probe = computed(() => PROBES[this.mode()]);
  protected readonly headingId = uniqueId('timer-probe-heading');

  private readonly timers = new Set<ReturnType<typeof setTimeout>>();

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      for (const id of this.timers) {
        clearTimeout(id);
      }
    });
  }

  protected start(): void {
    // Inside a template listener the view re-renders anyway, so this status is always shown.
    const waiting = 'Timer running: the callback fires in 1 second.';
    if (this.mode() === 'signal') {
      this.signalStatus.set(waiting);
    } else {
      this.fieldStatus = waiting;
    }
    const id = setTimeout(() => {
      this.timers.delete(id);
      this.onTimer();
    }, PROBE_DELAY_MS);
    this.timers.add(id);
  }

  /** A (click) listener in the template: Angular marks this view dirty and re-renders it. */
  protected refresh(): void {
    this.log.add(
      'signals',
      'Plain field: a (click) listener in the template marked the card for check, so Angular re-rendered it and the stale number caught up.',
    );
  }

  private onTimer(): void {
    const fired = 'Timer fired.';
    switch (this.mode()) {
      case 'plain':
        this.fieldCount++; // changes in memory; the view is never told
        this.fieldStatus = fired;
        this.log.add(
          'signals',
          `Plain field: setTimeout set fieldCount = ${this.fieldCount}, but nothing told Angular, so the card still shows the old number.`,
          'warn',
        );
        break;
      case 'signal':
        this.signalCount.update((n) => n + 1); // the template reads it: this view is marked dirty
        this.signalStatus.set(fired);
        this.log.add(
          'signals',
          `Signal: setTimeout set signalCount = ${this.signalCount()}. The template reads it, so Angular re-rendered the card.`,
          'success',
        );
        break;
      case 'mark-for-check':
        this.fieldCount++;
        this.fieldStatus = fired;
        this.cdr.markForCheck(); // mark dirty AND schedule a render (zoneless)
        this.log.add(
          'signals',
          `markForCheck(): setTimeout set fieldCount = ${this.fieldCount} and called markForCheck(), so Angular re-rendered the card.`,
          'success',
        );
        break;
    }
  }
}
