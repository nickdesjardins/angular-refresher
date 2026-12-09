import { Component, input } from '@angular/core';

/**
 * Maps a build status to a badge with @switch.
 *
 * - Consecutive @case blocks without a body share the next body: 'queued' and 'running' both
 *   render "In progress". There is no fall-through between cases with bodies and no `break`.
 * - @case compares with `===` against the @switch value.
 * - @default renders for any value no @case matched, here statuses the server added later.
 */
@Component({
  selector: 'app-build-status-badge',
  template: `
    @switch (status()) {
      @case ('queued')
      @case ('running') {
        <span class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
          In progress ({{ status() }})
        </span>
      }
      @case ('passed') {
        <span class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">Passed</span>
      }
      @case ('failed')
      @case ('cancelled') {
        <span class="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-900">
          Stopped ({{ status() }})
        </span>
      }
      @default {
        <span class="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
          Unknown status: {{ status() }}
        </span>
      }
    }
  `,
  host: { class: 'inline-block' },
})
export class BuildStatusBadge {
  readonly status = input.required<string>();
}
