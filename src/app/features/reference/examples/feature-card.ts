import { httpResource } from '@angular/common/http';
import { Component, input } from '@angular/core';
import { AngularFeature } from '../../../core/http/api-models';

/**
 * Testing-guide example: a component that loads data with `httpResource()`.
 * The request is re-sent whenever `featureId` changes. Tested in feature-card.spec.ts.
 */
@Component({
  selector: 'app-feature-card',
  template: `
    @if (feature.hasValue()) {
      <h3 class="font-semibold">{{ feature.value().name }}</h3>
      <p>{{ feature.value().summary }}</p>
    } @else if (feature.error()) {
      <p role="alert">Could not load “{{ featureId() }}”.</p>
    } @else {
      <p>Loading…</p>
    }
  `,
})
export class FeatureCard {
  readonly featureId = input.required<string>();

  protected readonly feature = httpResource<AngularFeature>(
    () => `/api/features/${encodeURIComponent(this.featureId())}`,
  );
}
