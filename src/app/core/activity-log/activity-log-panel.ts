import { Component, computed, inject, input } from '@angular/core';
import { uniqueId } from '../../shared/utils/unique-id';
import { ActivityLog, LogEntry, LogLevel, LogSource } from './activity-log';

const SOURCE_BADGE: Record<LogSource, string> = {
  app: 'bg-slate-200 text-slate-800',
  router: 'bg-sky-100 text-sky-900',
  guard: 'bg-amber-100 text-amber-900',
  resolver: 'bg-teal-100 text-teal-900',
  http: 'bg-violet-100 text-violet-900',
  server: 'bg-indigo-100 text-indigo-900',
  signals: 'bg-emerald-100 text-emerald-900',
  effect: 'bg-lime-100 text-lime-900',
  forms: 'bg-pink-100 text-pink-900',
  rxjs: 'bg-fuchsia-100 text-fuchsia-900',
  di: 'bg-orange-100 text-orange-900',
  defer: 'bg-cyan-100 text-cyan-900',
  lifecycle: 'bg-stone-200 text-stone-800',
};

const LEVEL_TEXT: Record<LogLevel, string> = {
  info: 'text-slate-800',
  success: 'text-emerald-800',
  warn: 'text-amber-900',
  error: 'text-rose-800',
};

interface LogRow extends LogEntry {
  readonly time: string;
  readonly badgeClass: string;
  readonly textClass: string;
}

/**
 * Renders the shared ActivityLog, newest entry first, optionally filtered by source.
 *
 * Accessibility: the scroll container has `role="log"` (an implicit polite live region) so
 * assistive tech announces new entries, and it is focusable (`tabindex="0"`) so keyboard users can
 * scroll it (axe rule "scrollable-region-focusable"). The role sits on the wrapper, not the <ol>,
 * so the list keeps its list semantics (axe rule "listitem").
 *
 * When a page shows two panels over the same sources, set `[live]="false"` on the second one so
 * each event is announced once. That panel becomes a named `role="group"` instead of a log.
 *
 * Usage (inside a DemoSection so the <h3> follows an <h2>):
 *   <app-activity-log-panel heading="Interceptor log" [sources]="['http', 'server']" />
 */
@Component({
  selector: 'app-activity-log-panel',
  template: `
    <section class="panel p-0" [attr.aria-labelledby]="headingId">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <h3 [id]="headingId" class="font-semibold text-slate-900">{{ heading() }}</h3>
        <div class="flex items-center gap-3">
          <span class="text-xs text-slate-600">{{ rows().length }} {{ rows().length === 1 ? 'event' : 'events' }}</span>
          <button type="button" class="btn btn-secondary px-2.5 py-1 text-xs" (click)="clear()">
            Clear<span class="sr-only"> {{ heading() }}</span>
          </button>
        </div>
      </div>
      <div
        [attr.role]="live() ? 'log' : 'group'"
        [attr.aria-relevant]="live() ? 'additions' : null"
        [attr.aria-labelledby]="headingId"
        class="overflow-y-auto px-4 py-2"
        [style.max-height]="maxHeight()"
        tabindex="0"
      >
        <ol class="divide-y divide-slate-100 text-sm">
          @for (row of rows(); track row.id) {
            <li class="flex items-start gap-2 py-1.5">
              <span class="w-16 shrink-0 font-mono text-xs leading-5 text-slate-600">{{ row.time }}</span>
              <span class="shrink-0 rounded px-1.5 font-mono text-xs leading-5" [class]="row.badgeClass">{{
                row.source
              }}</span>
              <span class="min-w-0 wrap-break-word" [class]="row.textClass">{{ row.message }}</span>
            </li>
          } @empty {
            <li class="py-2 text-slate-600">{{ emptyText() }}</li>
          }
        </ol>
      </div>
    </section>
  `,
  host: { class: 'block' },
})
export class ActivityLogPanel {
  private readonly log = inject(ActivityLog);

  readonly heading = input('Activity log');
  /** Only show these sources. Omit to show everything. */
  readonly sources = input<readonly LogSource[]>();
  readonly emptyText = input('Nothing logged yet. Interact with the demo to see events here.');
  readonly maxHeight = input('18rem');
  /** Announce new entries to screen readers. Turn off for a second view of the same sources. */
  readonly live = input(true);

  protected readonly headingId = uniqueId('activity-log-heading');

  /** Derived view model: filter + newest-first + display fields, recomputed only when inputs/log change. */
  protected readonly rows = computed<readonly LogRow[]>(() => {
    const sources = this.sources();
    const entries = this.log.entries();
    const visible = sources ? entries.filter((entry) => sources.includes(entry.source)) : entries;
    return visible
      .map((entry) => ({
        ...entry,
        time: `+${(entry.at / 1000).toFixed(2)}s`,
        badgeClass: SOURCE_BADGE[entry.source],
        textClass: LEVEL_TEXT[entry.level],
      }))
      .reverse();
  });

  protected clear(): void {
    this.log.clear(this.sources());
  }
}
