import { Component, inject, input } from '@angular/core';
import { BETA_FLAGS, FEATURE_FLAGS } from './feature-flags';

/** Renders differently depending on the FEATURE_FLAGS value visible from where it sits. */
@Component({
  selector: 'app-flag-readout',
  template: `
    <div class="h-full rounded-lg border border-slate-300 bg-white p-3 text-sm">
      <p class="font-medium text-slate-900">{{ label() }}</p>
      <p class="mt-1 text-slate-700">
        <code class="code-inline">inject(FEATURE_FLAGS)</code> came from
        <strong class="text-slate-900">{{ flags.source }}</strong>.
      </p>
      <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
        <dt class="font-mono text-xs leading-5 text-slate-700">newCheckout</dt>
        <dd class="font-mono text-slate-900">{{ flags.newCheckout }}</dd>
        <dt class="font-mono text-xs leading-5 text-slate-700">betaBadges</dt>
        <dd class="font-mono text-slate-900">{{ flags.betaBadges }}</dd>
      </dl>
      <p class="mt-3 flex flex-wrap items-center gap-2 text-slate-800">
        Checkout:
        <span class="rounded-md border border-slate-400 bg-slate-50 px-2 py-0.5 font-medium">
          {{ flags.newCheckout ? 'One-click checkout' : 'Classic checkout' }}
        </span>
        @if (flags.betaBadges) {
          <span class="rounded-full bg-fuchsia-100 px-2 py-0.5 text-xs font-semibold text-fuchsia-900">
            Beta
          </span>
        }
      </p>
    </div>
  `,
  host: { class: 'block' },
})
export class FlagReadout {
  readonly label = input.required<string>();

  protected readonly flags = inject(FEATURE_FLAGS);
}

/** Everything inside this component (its own template included) sees BETA_FLAGS instead. */
@Component({
  selector: 'app-beta-area',
  imports: [FlagReadout],
  providers: [{ provide: FEATURE_FLAGS, useValue: BETA_FLAGS }],
  template: `
    <div class="h-full rounded-xl border-2 border-dashed border-fuchsia-700 p-3">
      <h4 class="font-semibold text-slate-900">BetaArea</h4>
      <p class="mt-0.5 font-mono text-xs text-slate-700">
        providers: [&#123; provide: FEATURE_FLAGS, useValue: BETA_FLAGS &#125;]
      </p>
      <app-flag-readout class="mt-3" label="Inside BetaArea" />
    </div>
  `,
  host: { class: 'block' },
})
export class BetaArea {}

@Component({
  selector: 'app-feature-flags-demo',
  imports: [BetaArea, FlagReadout],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: one token, two answers</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        The same FlagReadout component appears twice. Outside BetaArea it gets the token's root
        default; inside, BetaArea's <code class="code-inline">useValue</code> provider wins because it
        is closer.
      </p>
      <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <app-flag-readout label="Outside BetaArea" />
        <app-beta-area />
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class FeatureFlagsDemo {}
