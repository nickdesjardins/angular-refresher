import { httpResource } from '@angular/common/http';
import { Component, computed, signal } from '@angular/core';
import { AngularFeature } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';
import { describeHttpError } from '../shared/http-error';
import { ResourceState } from './resource-state';

const FEATURE_IDS = ['signals', 'resource-api', 'zoneless', 'signal-forms'] as const;
const MISSING_ID = 'no-such-feature';
const LOCAL_MARK = ' (edited locally)';

/**
 * httpResource(): an HTTP GET described by a reactive function. When `featureId()` changes, the
 * old request is cancelled and a new one starts; returning `undefined` means "no request" (idle).
 * It goes through HttpClient, so interceptors and HttpTestingController work as usual.
 *
 * No `defaultValue` here on purpose: the value type is `AngularFeature | undefined`, and
 * `hasValue()` is the type guard that removes the `undefined`.
 */
@Component({
  selector: 'app-feature-card',
  imports: [ResourceState],
  template: `
    <div class="panel flex h-full flex-col gap-4">
      <div>
        <h3 class="font-mono text-lg font-semibold text-slate-900">httpResource()</h3>
        <p class="mt-1 text-sm text-slate-700">
          <code class="code-inline">GET /api/features/:id</code>. The URL function reads
          <code class="code-inline">featureId()</code>; returning undefined keeps the resource idle.
        </p>
      </div>

      <div>
        <label class="field-label" [for]="selectId">Feature id</label>
        <select #picker class="field-input mt-1" [id]="selectId" (change)="choose(picker.value)">
          <option value="" [selected]="featureId() === undefined">None (no request)</option>
          @for (id of featureIds; track id) {
            <option [value]="id" [selected]="id === featureId()">{{ id }}</option>
          }
          <option [value]="missingId" [selected]="featureId() === missingId">{{ missingId }} (404)</option>
        </select>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-secondary" [disabled]="!canReload()" (click)="feature.reload()">
          reload()
        </button>
        <button type="button" class="btn btn-secondary" [disabled]="!canEditLocally()" (click)="editLocally()">
          Edit locally: update()
        </button>
      </div>

      <app-resource-state
        label="httpResource()"
        [status]="feature.status()"
        [isLoading]="feature.isLoading()"
        [hasValue]="feature.hasValue()"
      />

      <div class="min-h-28 rounded-lg bg-slate-50 p-3 text-sm">
        @switch (feature.status()) {
          @case ('idle') {
            <p class="text-slate-700">Pick a feature. No request has been sent.</p>
          }
          @case ('loading') {
            <p class="text-slate-700">Loading…</p>
          }
          @case ('error') {
            <p class="font-medium text-rose-800">{{ errorText() }}</p>
            <p class="mt-1 text-slate-700">
              Reading value() now would throw, so the template checks the status first.
            </p>
          }
          @default {
            <!-- resolved, reloading or local. hasValue() narrows value() to AngularFeature. -->
            @if (feature.hasValue()) {
              @let shown = feature.value();
              @if (feature.status() === 'reloading') {
                <p class="mb-1 text-xs font-medium text-indigo-900">Reloading: the previous value stays visible.</p>
              }
              <p class="font-semibold text-slate-900">{{ shown.name }}</p>
              <p class="text-xs text-slate-600">
                {{ shown.category }} · introduced in v{{ shown.introduced }} ·
                {{ shown.stable === null ? 'not stable yet' : 'stable since v' + shown.stable }}
              </p>
              <p class="mt-2 text-slate-700">{{ shown.summary }}</p>
              <p class="mt-2 text-xs text-slate-600">statusCode(): {{ statusCodeText() }}</p>
            } @else {
              <!-- reload() after an error: there is no previous value to keep showing. -->
              <p class="text-slate-700">Reloading…</p>
            }
          }
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class FeatureCard {
  protected readonly featureIds = FEATURE_IDS;
  protected readonly missingId = MISSING_ID;
  protected readonly selectId = uniqueId('feature-id');

  protected readonly featureId = signal<string | undefined>(undefined);

  protected readonly feature = httpResource<AngularFeature>(() => {
    const id = this.featureId();
    return id ? `/api/features/${encodeURIComponent(id)}` : undefined;
  });

  protected readonly errorText = computed(() => describeHttpError(this.feature.error()));

  /**
   * statusCode() goes back to undefined with every new request (reload() included) until its
   * response arrives, and after set()/update(): a local value never came from the server.
   */
  protected readonly statusCodeText = computed(() => {
    const code = this.feature.statusCode();
    if (code !== undefined) {
      return String(code);
    }
    return this.feature.status() === 'local' ? 'none (local value)' : 'none yet (reload in flight)';
  });

  /**
   * reload() returns false and does nothing while idle, loading, or already reloading. The button
   * stays enabled during 'reloading' anyway: disabling the button that has keyboard focus would
   * throw focus back to the page.
   */
  protected readonly canReload = computed(() => {
    const status = this.feature.status();
    return status !== 'idle' && status !== 'loading';
  });

  /** Only edit a value that came from the server (or a previous local edit). */
  protected readonly canEditLocally = computed(() => {
    const status = this.feature.status();
    return status === 'resolved' || status === 'local';
  });

  protected choose(id: string): void {
    this.featureId.set(id || undefined);
  }

  /** An optimistic edit: status becomes 'local' until reload() or a new id fetches server data. */
  protected editLocally(): void {
    // hasValue() guards the error state (where update() would throw while reading value()) and
    // narrows the resource type, so `feature` below is AngularFeature, not AngularFeature | undefined.
    if (this.feature.hasValue()) {
      this.feature.update((feature) =>
        feature.name.endsWith(LOCAL_MARK) ? feature : { ...feature, name: feature.name + LOCAL_MARK },
      );
    }
  }
}
