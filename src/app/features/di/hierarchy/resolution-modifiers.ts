import { assertInInjectionContext, Component, inject, InjectionToken, input } from '@angular/core';
import { describeError } from '../injection/caught-error';
import { RootCounter } from '../injection/counters';

/** Provided by ResolutionModifiers (viewProviders) and again by ModifierProbeWithProvider (providers). */
export const PROVIDED_BY = new InjectionToken<string>('PROVIDED_BY');
/** Provided nowhere: shows the difference between `optional: true` and an NG0201 error. */
export const NEVER_PROVIDED = new InjectionToken<string>('NEVER_PROVIDED');

export interface ResolutionRow {
  readonly call: string;
  readonly result: string;
  readonly found: boolean;
}

function row(call: string, resolve: () => string | null): ResolutionRow {
  try {
    const value = resolve();
    return { call, result: value === null ? 'null' : `"${value}"`, found: value !== null };
  } catch (error) {
    const { code } = describeError(error);
    return { call, result: `threw ${code ?? 'an error'}`, found: false };
  }
}

/**
 * An inject helper that runs every lookup from the CALLER's position in the element tree and
 * records the outcome. Errors are caught so the page can show them.
 */
export function injectResolutionReport(): readonly ResolutionRow[] {
  assertInInjectionContext(injectResolutionReport);
  return [
    row('inject(PROVIDED_BY)', () => inject(PROVIDED_BY)),
    row('inject(PROVIDED_BY, { self: true, optional: true })', () =>
      inject(PROVIDED_BY, { self: true, optional: true }),
    ),
    row('inject(PROVIDED_BY, { skipSelf: true })', () => inject(PROVIDED_BY, { skipSelf: true })),
    row('inject(PROVIDED_BY, { host: true })', () => inject(PROVIDED_BY, { host: true })),
    row('inject(RootCounter, { host: true, optional: true })', () => {
      const counter = inject(RootCounter, { host: true, optional: true });
      return counter && `RootCounter #${counter.id}`;
    }),
    row('inject(NEVER_PROVIDED, { optional: true })', () =>
      inject(NEVER_PROVIDED, { optional: true }),
    ),
    row('inject(NEVER_PROVIDED)', () => inject(NEVER_PROVIDED)),
  ];
}

/** Presentational list of report rows; the lookups themselves happen in the probes below. */
@Component({
  selector: 'app-resolution-report',
  template: `
    <div class="h-full rounded-xl border-2 p-4" [class]="providesToken() ? 'border-teal-700' : 'border-slate-300'">
      <h4 class="font-semibold text-slate-900">{{ heading() }}</h4>
      <p class="mt-0.5 font-mono text-xs text-slate-700">{{ providersNote() }}</p>
      <dl class="mt-3 space-y-2 text-sm">
        @for (item of rows(); track item.call) {
          <div>
            <dt class="font-mono text-xs wrap-break-word text-slate-700">{{ item.call }}</dt>
            <dd
              class="font-mono font-semibold"
              [class]="item.found ? 'text-emerald-800' : 'text-rose-800'"
            >
              <span aria-hidden="true">→ </span>{{ item.result }}
            </dd>
          </div>
        }
      </dl>
    </div>
  `,
  host: { class: 'block' },
})
export class ResolutionReport {
  readonly heading = input.required<string>();
  readonly providersNote = input.required<string>();
  readonly rows = input.required<readonly ResolutionRow[]>();
  readonly providesToken = input(false);
}

/** Provides nothing itself: every successful lookup comes from above. */
@Component({
  selector: 'app-modifier-probe',
  imports: [ResolutionReport],
  template: `
    <app-resolution-report
      heading="Probe A"
      providersNote="no providers of its own"
      [rows]="rows"
    />
  `,
  host: { class: 'block' },
})
export class ModifierProbe {
  protected readonly rows = injectResolutionReport();
}

/** Provides PROVIDED_BY on its own element, which changes the self/skipSelf/host answers. */
@Component({
  selector: 'app-modifier-probe-with-provider',
  imports: [ResolutionReport],
  providers: [{ provide: PROVIDED_BY, useValue: 'probe B (own providers)' }],
  template: `
    <app-resolution-report
      heading="Probe B"
      providersNote="providers: [PROVIDED_BY]"
      [rows]="rows"
      [providesToken]="true"
    />
  `,
  host: { class: 'block' },
})
export class ModifierProbeWithProvider {
  protected readonly rows = injectResolutionReport();
}

/**
 * The parent of both probes. It uses `viewProviders` on purpose: when `host: true` reaches the
 * host component it only looks at that component's viewProviders (plain `providers` there would
 * be invisible to it), and it never continues to the root injector.
 */
@Component({
  selector: 'app-resolution-modifiers',
  imports: [ModifierProbe, ModifierProbeWithProvider],
  viewProviders: [{ provide: PROVIDED_BY, useValue: 'parent (viewProviders)' }],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: the same lookups from two positions</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        This panel provides <code class="code-inline">PROVIDED_BY</code> in its
        <code class="code-inline">viewProviders</code>. Both probes below are in its template and run
        identical <code class="code-inline">inject()</code> calls in a field initializer. Probe B
        also provides the token itself. Green results were found; red ones are
        <code class="code-inline">null</code> or an error that was caught.
      </p>
      <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <app-modifier-probe />
        <app-modifier-probe-with-provider />
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class ResolutionModifiers {}
