import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { AngularFeature } from '../../../core/http/api-models';
import { LAB_PATHS } from '../lab-paths';
import { RichText } from '../../../shared/ui/rich-text';

let instancesCreated = 0;

/**
 * /routing/features/:id
 *
 * Both inputs are set by the router (withComponentInputBinding()):
 * - `id` from the `:id` path param,
 * - `feature` from `resolve: { feature: featureResolver }`, already loaded when the page appears.
 *
 * Prev/next links only change the `:id` param. The router then REUSES this component instance:
 * the resolver runs again and the inputs change. That is why the code reacts to inputs (signals,
 * computed) instead of reading values once in a constructor or ngOnInit.
 */
@Component({
  selector: 'app-feature-detail',
  imports: [RouterLink, RichText],
  template: `
    <article class="space-y-5">
      <nav aria-label="Feature pagination" class="flex flex-wrap items-center justify-between gap-3 text-sm">
        <a #allFeaturesLink class="link" [routerLink]="featuresPath">← All features</a>
        @if (neighbours(); as n) {
          <span class="flex gap-4">
            @if (n.previous; as previous) {
              <a class="link" [routerLink]="[featuresPath, previous.id]">
                <span aria-hidden="true">‹ </span>Previous<span class="sr-only">: {{ previous.name }}</span>
              </a>
            }
            @if (n.next; as next) {
              <a class="link" [routerLink]="[featuresPath, next.id]">
                Next<span class="sr-only">: {{ next.name }}</span><span aria-hidden="true"> ›</span>
              </a>
            }
          </span>
        } @else if (order.error()) {
          <button type="button" class="btn btn-secondary px-2.5 py-1 text-xs" (click)="retryOrder(allFeaturesLink)">
            Retry loading previous/next links
          </button>
        } @else {
          <span class="text-slate-600">Loading previous/next links…</span>
        }
      </nav>

      <header>
        <p class="text-sm font-medium text-violet-800">{{ feature().category }}</p>
        <h3 data-route-focus tabindex="-1" class="text-2xl font-semibold text-slate-900">{{ feature().name }}</h3>
      </header>

      <p class="leading-relaxed text-slate-800"><app-rich-text [text]="feature().summary" /></p>

      <dl class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div class="rounded-lg bg-slate-100 p-3">
          <dt class="text-slate-600">First shipped in</dt>
          <dd class="font-semibold text-slate-900">Angular {{ feature().introduced }}</dd>
        </div>
        <div class="rounded-lg bg-slate-100 p-3">
          <dt class="text-slate-600">Stable since</dt>
          <dd class="font-semibold text-slate-900">{{ stableText() }}</dd>
        </div>
        <div class="rounded-lg bg-slate-100 p-3">
          <dt class="text-slate-600">Replaces</dt>
          <dd class="font-semibold text-slate-900">{{ feature().replaces }}</dd>
        </div>
      </dl>

      <div class="rounded-lg border border-teal-700 bg-teal-50 p-3 text-sm text-teal-950">
        <p class="font-semibold">How this page got its data</p>
        <ul class="mt-1 list-disc space-y-1 pl-5">
          <li>
            <code class="code-inline">id</code> input = <code class="code-inline">"{{ id() }}"</code>, from the
            <code class="code-inline">:id</code> path param.
          </li>
          <li>
            <code class="code-inline">feature</code> input, from <code class="code-inline">featureResolver</code>: the
            router fetched it before showing this page (watch the resolver log while you click Next).
          </li>
          <li>
            This is component instance #{{ instanceNumber }}, and it has shown {{ idChanges() + 1 }}
            {{ idChanges() === 0 ? 'feature' : 'features' }} so far. Previous/next reuse it, so its request for the
            order of these links (<code class="code-inline">GET /api/features?sort=name</code>) runs once for this
            instance, however many times you click Next.
          </li>
        </ul>
      </div>
    </article>
  `,
})
export class FeatureDetail {
  /** From the `:id` path param. */
  readonly id = input.required<string>();
  /** From `resolve: { feature: featureResolver }`. */
  readonly feature = input.required<AngularFeature>();

  protected readonly featuresPath = LAB_PATHS.features;
  /** Proves reuse: the number only changes when the router creates a NEW instance. */
  protected readonly instanceNumber = ++instancesCreated;

  /**
   * How many times `id` changed for THIS instance. linkedSignal's computation receives the
   * previous value, which makes it a tidy way to accumulate over a source signal's changes.
   * (Like computed(), it is lazy: it sees the changes that happened between two reads as one. The
   * template reads it after every navigation, so here each prev/next click counts.)
   */
  protected readonly idChanges = linkedSignal<string, number>({
    source: this.id,
    computation: (_id, previous) => (previous === undefined ? 0 : previous.value + 1),
  });

  /**
   * The navigation order for prev/next (the catalogue sorted by name). The URL never changes, so
   * this request runs once per component instance, not on every prev/next click.
   */
  protected readonly order = httpResource<readonly AngularFeature[]>(() => '/api/features?sort=name');

  protected readonly neighbours = computed(() => {
    if (!this.order.hasValue()) {
      return null;
    }
    const list = this.order.value();
    const index = list.findIndex((feature) => feature.id === this.id());
    return {
      previous: index > 0 ? list[index - 1] : null,
      next: index >= 0 && index < list.length - 1 ? list[index + 1] : null,
    };
  });

  protected readonly stableText = computed(() => {
    const stable = this.feature().stable;
    return stable === null ? 'Not stable yet' : `Angular ${stable}`;
  });

  constructor() {
    inject(ActivityLog).add('router', `FeatureDetail instance #${this.instanceNumber} created`);
  }

  /** On success the retry button is replaced by the links: keep focus in this nav, next to them. */
  protected retryOrder(allFeaturesLink: HTMLElement): void {
    allFeaturesLink.focus();
    this.order.reload();
  }
}
