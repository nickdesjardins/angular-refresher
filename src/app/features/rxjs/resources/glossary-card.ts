import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { GlossaryEntry } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';
import { describeHttpError } from '../shared/http-error';
import { ResourceState } from './resource-state';

interface PackageOption {
  readonly value: string;
  readonly label: string;
}

const PACKAGES: readonly PackageOption[] = [
  { value: '@angular/core/rxjs-interop', label: '@angular/core/rxjs-interop' },
  { value: '@angular/common/http', label: '@angular/common/http' },
  { value: '@angular/forms/signals', label: '@angular/forms/signals' },
  { value: 'rxjs', label: 'rxjs' },
  { value: '@angular/animations', label: '@angular/animations (no entries)' },
  { value: 'boom', label: 'boom (server error 500)' },
];

/**
 * rxResource(): the same resource contract, but `stream` returns an Observable, so RxJS operators
 * can shape the data. The resource subscribes, and unsubscribes when params change (cancelling the
 * request) or the component is destroyed. The stream must emit at least once: one that completes
 * without a value puts the resource in the error state (NG0991).
 */
@Component({
  selector: 'app-glossary-card',
  imports: [ResourceState],
  template: `
    <div class="panel flex h-full flex-col gap-4">
      <div>
        <h3 class="font-mono text-lg font-semibold text-slate-900">rxResource()</h3>
        <p class="mt-1 text-sm text-slate-700">
          <code class="code-inline">GET /api/glossary?q=</code> as an Observable, post-processed with
          <code class="code-inline">map()</code>.
        </p>
      </div>

      <div>
        <label class="field-label" [for]="selectId">Package</label>
        <select #picker class="field-input mt-1" [id]="selectId" (change)="choose(picker.value)">
          <option value="" [selected]="pkg() === undefined">None (no request)</option>
          @for (option of packages; track option.value) {
            <option [value]="option.value" [selected]="option.value === pkg()">{{ option.label }}</option>
          }
        </select>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-secondary" [disabled]="!canReload()" (click)="entries.reload()">
          reload()
        </button>
        <button type="button" class="btn btn-secondary" [disabled]="!canEditLocally()" (click)="removeFirst()">
          Remove first locally: update()
        </button>
      </div>

      <app-resource-state
        label="rxResource()"
        [status]="entries.status()"
        [isLoading]="entries.isLoading()"
        [hasValue]="entries.hasValue()"
      />

      <div class="min-h-28 rounded-lg bg-slate-50 p-3 text-sm">
        @switch (entries.status()) {
          @case ('idle') {
            <p class="text-slate-700">Pick a package. No request has been sent.</p>
          }
          @case ('loading') {
            <p class="text-slate-700">Loading…</p>
          }
          @case ('error') {
            <p class="font-medium text-rose-800">{{ errorText() }}</p>
          }
          @default {
            @let list = entries.value();
            @if (entries.error()) {
              <!-- reload() after an error: value() is the defaultValue again, so don't call it a result. -->
              <p class="text-slate-700">Reloading…</p>
            } @else if (list.length === 0) {
              <p class="text-slate-700">No glossary entries for this package.</p>
            } @else {
              @if (entries.status() === 'reloading') {
                <p class="mb-1 text-xs font-medium text-indigo-900">Reloading: the previous value stays visible.</p>
              }
              <ul class="space-y-1">
                @for (entry of list; track entry.id) {
                  <li>
                    <code class="font-mono text-slate-900">{{ entry.name }}</code>
                    <span class="text-xs text-slate-600"> {{ entry.kind }}</span>
                  </li>
                }
              </ul>
            }
          }
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class GlossaryCard {
  private readonly http = inject(HttpClient);

  protected readonly packages = PACKAGES;
  protected readonly selectId = uniqueId('glossary-package');
  protected readonly pkg = signal<string | undefined>(undefined);

  protected readonly entries = rxResource({
    params: () => this.pkg(),
    stream: ({ params }) =>
      this.http.get<GlossaryEntry[]>('/api/glossary', { params: { q: params } }).pipe(
        // The API also matches names and summaries; keep only entries that live in this package.
        map((entries) => entries.filter((entry) => entry.pkg === params)),
      ),
    defaultValue: [],
  });

  protected readonly errorText = computed(() => describeHttpError(this.entries.error()));

  protected readonly canReload = computed(() => {
    const status = this.entries.status();
    return status !== 'idle' && status !== 'loading';
  });

  protected readonly canEditLocally = computed(() => {
    const status = this.entries.status();
    return status === 'resolved' || status === 'local';
  });

  protected choose(value: string): void {
    this.pkg.set(value || undefined);
  }

  /** An optimistic delete: the entry disappears now; a real app would also send the DELETE. */
  protected removeFirst(): void {
    this.entries.update((entries) => entries.slice(1));
  }
}
