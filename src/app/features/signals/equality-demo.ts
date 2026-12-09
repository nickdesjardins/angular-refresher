import { Component, computed, signal } from '@angular/core';
import { uniqueId } from '../../shared/utils/unique-id';

export interface PriceRange {
  readonly min: number;
  readonly max: number;
}

/** Custom equality: two ranges are "the same" when their numbers match, whatever the object. */
export function sameRange(a: PriceRange, b: PriceRange): boolean {
  return a.min === b.min && a.max === b.max;
}

const RANGES: readonly PriceRange[] = [
  { min: 50, max: 200 },
  { min: 20, max: 80 },
  { min: 100, max: 400 },
];

function describeRange(range: PriceRange): string {
  return `$${range.min} to $${range.max}`;
}

interface EqualityRow {
  readonly name: string;
  readonly equality: string;
  readonly value: string;
  readonly runs: number;
}

/**
 * signal(value, { equal }): the equality function decides whether a write is a change.
 *
 * Both signals receive exactly the same writes. `byReference` uses the default (Object.is), so a new
 * object with the same numbers still counts as a change and its dependent computed re-runs.
 * `byValue` compares the numbers, so that write is ignored and nothing downstream runs.
 *
 * Like MemoDemo, each dependent computed counts its runs in a plain field (writing a signal inside
 * computed() throws NG0600); the handlers read the computeds, as a template would, and copy the
 * counts into the `rows` signal for display.
 */
@Component({
  selector: 'app-equality-demo',
  template: `
    <div class="panel h-full">
      <h3 class="text-lg font-semibold text-slate-900">Custom equality: when is a write a change?</h3>
      <p class="mt-1 text-sm text-slate-700">
        Two signals hold a price range. Only the second one was created with an
        <code class="code-inline">equal</code> function that compares the numbers.
      </p>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary" (click)="setSameNumbers()">
          Set a new object, same numbers
        </button>
        <button type="button" class="btn btn-secondary" (click)="setNewNumbers()">Set different numbers</button>
      </div>
      <!-- On narrow screens the table scrolls sideways: tabindex="0" lets keyboard users scroll it,
           and the region takes its name from the caption. -->
      <div
        class="mt-4 overflow-x-auto"
        tabindex="0"
        role="region"
        [attr.aria-labelledby]="captionId"
      >
        <table class="w-full text-left text-sm">
          <caption [id]="captionId" class="sr-only">
            How often each signal's dependent computed ran
          </caption>
          <thead>
            <tr class="border-b border-slate-300 text-xs text-slate-700">
              <th scope="col" class="py-1.5 pr-3 font-medium">Signal</th>
              <th scope="col" class="py-1.5 pr-3 font-medium">Equality</th>
              <th scope="col" class="py-1.5 pr-3 font-medium">Value</th>
              <th scope="col" class="py-1.5 font-medium">Dependent ran</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.name) {
              <tr class="border-b border-slate-200">
                <th scope="row" class="py-2 pr-3 font-mono font-medium text-slate-900">{{ row.name }}</th>
                <td class="py-2 pr-3 text-slate-700">{{ row.equality }}</td>
                <td class="py-2 pr-3 text-slate-900">{{ row.value }}</td>
                <td class="py-2 font-mono font-semibold text-violet-800">{{ row.runs }}×</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p role="status" class="mt-3 min-h-10 text-sm text-slate-800">{{ message() }}</p>
    </div>
  `,
  host: { class: 'block' },
})
export class EqualityDemo {
  private readonly byReference = signal<PriceRange>(RANGES[0]);
  private readonly byValue = signal<PriceRange>(RANGES[0], { equal: sameRange });

  private referenceRuns = 0;
  private valueRuns = 0;
  private readonly referenceLabel = computed(() => {
    this.referenceRuns++;
    return describeRange(this.byReference());
  });
  private readonly valueLabel = computed(() => {
    this.valueRuns++;
    return describeRange(this.byValue());
  });

  private nextRange = 1;

  protected readonly rows = signal<readonly EqualityRow[]>([]);
  protected readonly message = signal('');
  protected readonly captionId = uniqueId('equality-caption');

  constructor() {
    // Read both computeds once so each starts with one run. Same result on the server and in the
    // browser, so the prerendered HTML matches the first client render.
    this.refreshRows();
  }

  protected setSameNumbers(): void {
    const current = this.byValue();
    this.byReference.set({ ...current });
    this.byValue.set({ ...current });
    this.refreshRows();
    this.message.set(
      'Both got a new object with the same numbers. Object.is saw a different reference, so byReference notified and its computed re-ran; sameRange() said "equal", so byValue ignored the write.',
    );
  }

  protected setNewNumbers(): void {
    const next = RANGES[this.nextRange];
    this.nextRange = (this.nextRange + 1) % RANGES.length;
    this.byReference.set(next);
    this.byValue.set(next);
    this.refreshRows();
    this.message.set('Different numbers are a change for both equality functions, so both computeds re-ran.');
  }

  private refreshRows(): void {
    const referenceValue = this.referenceLabel();
    const valueValue = this.valueLabel();
    this.rows.set([
      { name: 'byReference', equality: 'Object.is (default)', value: referenceValue, runs: this.referenceRuns },
      { name: 'byValue', equality: 'sameRange()', value: valueValue, runs: this.valueRuns },
    ]);
  }
}
