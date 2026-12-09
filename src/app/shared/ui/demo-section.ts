import { Component, input } from '@angular/core';
import { uniqueId } from '../utils/unique-id';

/**
 * A titled section of a lab page: `<section aria-labelledby>` + `<h2>`.
 *
 * Heading hierarchy used across the app (axe "heading-order" rule):
 *   h1 = page (PageHeader) → h2 = DemoSection → h3 = cards/panels inside a section.
 *
 * Usage:
 *   <app-demo-section heading="computed() is lazy and memoised" sectionId="computed"
 *                     summary="One-sentence explanation shown under the heading.">
 *     ...demo + notes...
 *   </app-demo-section>
 *
 * `sectionId` (optional) becomes the section's id so pages can link to it (#computed).
 *
 * In-page links (`routerLink` + `fragment`) are handled by the router's anchor scrolling
 * (`withInMemoryScrolling` in app.config.ts): ViewportScroller.scrollToAnchor() scrolls to the
 * element with that id and then calls `focus({ preventScroll: true })` on it. A plain <section>
 * cannot take focus, so linkable sections get `tabindex="-1"`: focusable from script, but not a Tab
 * stop. Keyboard and screen-reader users then continue from the section, not from the link
 * (WCAG 2.4.3 Focus Order). styles.css hides the focus ring for these programmatic targets.
 */
@Component({
  selector: 'app-demo-section',
  template: `
    <section
      class="mb-14"
      [attr.id]="sectionId() ?? null"
      [attr.tabindex]="sectionId() ? -1 : null"
      [attr.aria-labelledby]="headingId"
    >
      <h2 [id]="headingId" class="text-2xl font-semibold tracking-tight text-slate-900">
        {{ heading() }}
      </h2>
      @if (summary(); as summaryText) {
        <p class="mt-2 max-w-3xl leading-relaxed text-slate-700">{{ summaryText }}</p>
      }
      <div class="mt-6 space-y-6">
        <ng-content />
      </div>
    </section>
  `,
})
export class DemoSection {
  readonly heading = input.required<string>();
  readonly summary = input<string>();
  readonly sectionId = input<string>();

  protected readonly headingId = uniqueId('section-heading');
}
