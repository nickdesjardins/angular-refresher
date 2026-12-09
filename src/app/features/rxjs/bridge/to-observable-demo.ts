import { Component, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';

interface Line {
  readonly id: number;
  readonly source: 'click' | 'observable';
  readonly text: string;
}

/**
 * Three synchronous set() calls, one Observable emission, after the click handler has returned:
 * toObservable() reads the signal in an effect, and effects run later, once per change detection.
 */
@Component({
  selector: 'app-to-observable-demo',
  template: `
    <div class="flex flex-wrap gap-3">
      <button type="button" class="btn btn-primary" (click)="setThreeTimes()">Call value.set() three times</button>
      <button type="button" class="btn btn-secondary" (click)="lines.set([])">Clear the list</button>
    </div>

    <!-- Announces the outcome of each click; the list itself isn't live (it would also read out the first line on load). -->
    <p role="status" class="sr-only">{{ announcement() }}</p>

    <ol class="mt-4 space-y-1 font-mono text-xs">
      @for (line of lines(); track line.id) {
        <li
          class="rounded px-2 py-1"
          [class]="line.source === 'observable' ? 'bg-fuchsia-100 text-fuchsia-900' : 'bg-slate-100 text-slate-800'"
        >
          {{ line.text }}
        </li>
      } @empty {
        <li class="px-2 py-1 text-slate-700">The list is empty.</li>
      }
    </ol>
    <p class="mt-3 text-sm text-slate-700">
      Grey lines run inside the click handler, pink lines in the subscriber. The first pink line needed no click:
      like a BehaviorSubject, toObservable() starts with the signal's current value, but even that first value
      arrives asynchronously, from the effect's first run.
    </p>
  `,
  host: { class: 'block' },
})
export class ToObservableDemo {
  private nextId = 0;
  private readonly value = signal(0);
  protected readonly lines = signal<readonly Line[]>([]);
  protected readonly announcement = signal('');

  constructor() {
    // No takeUntilDestroyed() needed: toObservable() completes when this component is destroyed,
    // which ends the subscription.
    toObservable(this.value).subscribe((value) => {
      this.add('observable', `subscriber received ${value}`);
      if (value > 0) {
        this.announcement.set(`Three set() calls; the subscriber received only ${value}, after the click handler returned.`);
      }
    });
  }

  protected setThreeTimes(): void {
    for (let i = 0; i < 3; i++) {
      const next = this.value() + 1;
      this.value.set(next);
      this.add('click', `value.set(${next})`);
    }
    this.add('click', 'click handler returned');
  }

  private add(source: Line['source'], text: string): void {
    this.nextId += 1;
    const line: Line = { id: this.nextId, source, text };
    this.lines.update((lines) => [...lines, line]);
  }
}
