import { Component, inject, InjectionToken, input } from '@angular/core';

/**
 * Two plain tokens with no factory and no root provider. They exist only where a component lists
 * them, so `inject(..., { optional: true })` returns null anywhere they are not visible.
 */
export const FROM_PROVIDERS = new InjectionToken<string>('FROM_PROVIDERS');
export const FROM_VIEW_PROVIDERS = new InjectionToken<string>('FROM_VIEW_PROVIDERS');

/** Reports which of the two tokens are visible from where this component sits in the tree. */
@Component({
  selector: 'app-visibility-probe',
  template: `
    <div class="rounded-lg border border-slate-300 bg-white p-3 text-sm">
      <p class="font-medium text-slate-900">{{ label() }}</p>
      <dl class="mt-2 space-y-1">
        <div class="flex flex-wrap gap-x-2">
          <dt class="font-mono text-xs leading-5 text-slate-700">FROM_PROVIDERS</dt>
          <dd [class]="fromProviders ? 'font-semibold text-emerald-800' : 'font-semibold text-rose-800'">
            {{ fromProviders ?? 'null (not visible)' }}
          </dd>
        </div>
        <div class="flex flex-wrap gap-x-2">
          <dt class="font-mono text-xs leading-5 text-slate-700">FROM_VIEW_PROVIDERS</dt>
          <dd [class]="fromViewProviders ? 'font-semibold text-emerald-800' : 'font-semibold text-rose-800'">
            {{ fromViewProviders ?? 'null (not visible)' }}
          </dd>
        </div>
      </dl>
    </div>
  `,
  host: { class: 'block' },
})
export class VisibilityProbe {
  readonly label = input.required<string>();

  protected readonly fromProviders = inject(FROM_PROVIDERS, { optional: true });
  protected readonly fromViewProviders = inject(FROM_VIEW_PROVIDERS, { optional: true });
}

/**
 * `providers` are visible to this component, its own template (view children) AND content that a
 * parent projects into it. `viewProviders` are visible to this component and its own template only.
 */
@Component({
  selector: 'app-providers-host',
  imports: [VisibilityProbe],
  providers: [{ provide: FROM_PROVIDERS, useValue: 'visible' }],
  viewProviders: [{ provide: FROM_VIEW_PROVIDERS, useValue: 'visible' }],
  template: `
    <div class="rounded-xl border-2 border-sky-700 bg-sky-50 p-4">
      <h4 class="font-semibold text-slate-900">ProvidersHost</h4>
      <p class="mt-0.5 font-mono text-xs text-slate-700">
        providers: [FROM_PROVIDERS] · viewProviders: [FROM_VIEW_PROVIDERS]
      </p>
      <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <app-visibility-probe label="View child (written in ProvidersHost's own template)" />
        <!-- Whatever the parent puts between <app-providers-host> tags lands here. -->
        <ng-content />
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class ProvidersHost {}

@Component({
  selector: 'app-view-providers-demo',
  imports: [ProvidersHost, VisibilityProbe],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: who can see which provider?</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        Both probes are the same component, rendered inside the same ProvidersHost. The left one is
        part of ProvidersHost's own template. The right one is written in this demo's template and
        projected into ProvidersHost with <code class="code-inline">&lt;ng-content /&gt;</code>, so it
        cannot see <code class="code-inline">viewProviders</code>.
      </p>
      <app-providers-host class="mt-4">
        <app-visibility-probe label="Content child (projected in from the parent)" />
      </app-providers-host>
    </div>
  `,
  host: { class: 'block' },
})
export class ViewProvidersDemo {}
