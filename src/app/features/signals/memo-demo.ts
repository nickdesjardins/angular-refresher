import { Component, computed, signal } from '@angular/core';

const NOTES: readonly string[] = ['gift wrap', 'leave at the door', 'no receipt'];

/**
 * Makes computed()'s laziness and memoisation visible.
 *
 * `lineTotal` counts its own runs in a PLAIN field: writing a signal inside computed() throws
 * NG0600, because a computation must not change state. The template never reads `lineTotal`
 * directly; only the "Read" button does, so every read and every run is deliberate and countable.
 * The counters are copied into display signals in the click handlers, never during rendering.
 */
@Component({
  selector: 'app-memo-demo',
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Count the work done by a computed()</h3>
      <p class="mt-1 text-sm text-slate-700">
        <code class="code-inline">lineTotal = computed(() => quantity() * unitPrice())</code>.
        The demo also has a <code class="code-inline">note</code> signal that
        <code class="code-inline">lineTotal</code> never reads.
      </p>

      <ul class="mt-3 flex flex-wrap gap-2 text-sm">
        <li class="rounded-md bg-slate-100 px-2 py-1 font-mono text-slate-800">quantity = {{ quantity() }}</li>
        <li class="rounded-md bg-slate-100 px-2 py-1 font-mono text-slate-800">unitPrice = {{ unitPrice() }}</li>
        <li class="rounded-md bg-slate-100 px-2 py-1 font-mono text-slate-800">note = "{{ note() }}"</li>
      </ul>

      <div class="mt-4 flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary" (click)="readThreeTimes()">Read lineTotal() 3 times</button>
        <button type="button" class="btn btn-secondary" (click)="incrementQuantity()">
          Change quantity <span class="font-mono text-xs">(a dependency)</span>
        </button>
        <button type="button" class="btn btn-secondary" (click)="setSameQuantity()">
          Set quantity to {{ quantity() }} again
        </button>
        <button type="button" class="btn btn-secondary" (click)="changeNote()">
          Change note <span class="font-mono text-xs">(not a dependency)</span>
        </button>
      </div>

      <dl class="mt-4 grid grid-cols-3 gap-3 text-center">
        <div class="rounded-lg border border-slate-200 p-3">
          <dt class="text-xs font-medium text-slate-700">Times read</dt>
          <dd class="mt-1 font-mono text-2xl font-semibold text-slate-900">{{ reads() }}</dd>
        </div>
        <div class="rounded-lg border border-slate-200 p-3">
          <dt class="text-xs font-medium text-slate-700">Times computed</dt>
          <dd class="mt-1 font-mono text-2xl font-semibold text-violet-800">{{ runs() }}</dd>
        </div>
        <div class="rounded-lg border border-slate-200 p-3">
          <dt class="text-xs font-medium text-slate-700">Last value read</dt>
          <dd class="mt-1 font-mono text-2xl font-semibold text-slate-900">{{ lastValue() ?? '–' }}</dd>
        </div>
      </dl>

      <p role="status" class="mt-3 min-h-10 text-sm text-slate-800">{{ message() }}</p>
    </div>
  `,
})
export class MemoDemo {
  protected readonly quantity = signal(2);
  protected readonly unitPrice = signal(15);
  protected readonly note = signal(NOTES[0]);

  /** Bookkeeping only (see the class comment). */
  private computations = 0;
  private readonly lineTotal = computed(() => {
    this.computations++;
    return this.quantity() * this.unitPrice();
  });

  // What the template shows. Written only by the handlers below.
  protected readonly reads = signal(0);
  protected readonly runs = signal(0);
  protected readonly lastValue = signal<number | null>(null);
  protected readonly message = signal(
    'Nothing has read lineTotal() yet, so it has never computed: computed() is lazy.',
  );

  protected readThreeTimes(): void {
    const before = this.computations;
    let value = 0;
    for (let i = 0; i < 3; i++) {
      value = this.lineTotal();
    }
    const ran = this.computations - before;
    this.reads.update((count) => count + 3);
    this.runs.set(this.computations);
    this.lastValue.set(value);
    this.message.set(
      ran === 0
        ? '3 reads, 0 computations: nothing lineTotal() depends on has changed, so every read returned the cached value.'
        : '3 reads, 1 computation: the first read computed a fresh value, the other two returned it from the cache.',
    );
  }

  protected incrementQuantity(): void {
    this.quantity.update((quantity) => quantity + 1);
    this.message.set(
      'quantity changed, so lineTotal() is now stale. It has NOT recomputed: it waits until something reads it.',
    );
  }

  protected setSameQuantity(): void {
    this.quantity.set(this.quantity());
    this.message.set(
      'set() with an equal value (Object.is) is ignored: no notification, so lineTotal() is still valid.',
    );
  }

  protected changeNote(): void {
    this.note.update((note) => NOTES[(NOTES.indexOf(note) + 1) % NOTES.length]);
    this.message.set(
      'note changed, but lineTotal() never read it, so its cached value is still valid. Read it to check.',
    );
  }
}
