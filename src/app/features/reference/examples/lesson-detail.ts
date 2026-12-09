import { Component, input } from '@angular/core';

/**
 * Testing-guide example: a routed component that receives URL data as inputs.
 * With `provideRouter(routes, withComponentInputBinding())`, the `:slug` path parameter and the
 * `?tab=` query parameter are bound to the inputs of the same name (a missing key becomes
 * `undefined`). Tested in lesson-detail.spec.ts with RouterTestingHarness.
 */
@Component({
  selector: 'app-lesson-detail',
  template: `
    <h2 data-route-focus tabindex="-1">Lesson: {{ slug() }}</h2>
    @if (tab(); as activeTab) {
      <p>Tab: {{ activeTab }}</p>
    }
  `,
})
export class LessonDetail {
  readonly slug = input.required<string>();
  readonly tab = input<string>();
}
