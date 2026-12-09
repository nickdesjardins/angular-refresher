import { Component, computed, input, ResourceStatus } from '@angular/core';

const STATUS_BADGE: Readonly<Record<ResourceStatus, string>> = {
  idle: 'bg-slate-200 text-slate-800',
  loading: 'bg-sky-100 text-sky-900',
  reloading: 'bg-indigo-100 text-indigo-900',
  resolved: 'bg-emerald-100 text-emerald-900',
  error: 'bg-rose-100 text-rose-900',
  local: 'bg-amber-100 text-amber-900',
};

/**
 * Shows the signals every Resource exposes, so the three resource cards can be compared at a
 * glance. Plain inputs (not the resource object) keep this component purely presentational.
 */
@Component({
  selector: 'app-resource-state',
  template: `
    <dl class="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-white p-3 text-xs">
      <div>
        <dt class="font-mono text-slate-600">status()</dt>
        <dd class="mt-1">
          <span class="rounded px-1.5 py-0.5 font-mono font-semibold" [class]="badgeClass()">{{ status() }}</span>
        </dd>
      </div>
      <div>
        <dt class="font-mono text-slate-600">isLoading()</dt>
        <dd class="mt-1 font-mono font-semibold text-slate-900">{{ isLoading() }}</dd>
      </div>
      <div>
        <dt class="font-mono text-slate-600">hasValue()</dt>
        <dd class="mt-1 font-mono font-semibold text-slate-900">{{ hasValue() }}</dd>
      </div>
    </dl>
    <p class="sr-only" role="status">{{ label() }} status: {{ status() }}</p>
  `,
  host: { class: 'block' },
})
export class ResourceState {
  /** Names the resource in the screen-reader announcement, e.g. "httpResource()". */
  readonly label = input.required<string>();
  readonly status = input.required<ResourceStatus>();
  readonly isLoading = input.required<boolean>();
  readonly hasValue = input.required<boolean>();

  protected readonly badgeClass = computed(() => STATUS_BADGE[this.status()]);
}
