import { Component, input } from '@angular/core';

/**
 * Page title block used at the top of every route.
 *
 * The <h1> carries `data-route-focus` + `tabindex="-1"`: after each client-side navigation the
 * shell moves keyboard focus here (see core/a11y/route-focus.ts), so screen-reader users hear the
 * new page title instead of being left on the link they clicked.
 *
 * Usage:
 *   <app-page-header heading="Signals & State Lab" eyebrow="Lab 1">
 *     <p>Intro paragraph(s) projected through <ng-content />.</p>
 *   </app-page-header>
 */
@Component({
  selector: 'app-page-header',
  template: `
    <header class="mb-10 border-b border-slate-200 pb-8">
      @if (eyebrow(); as eyebrowText) {
        <p class="text-sm font-semibold tracking-wide text-violet-700 uppercase">{{ eyebrowText }}</p>
      }
      <h1
        data-route-focus
        tabindex="-1"
        class="mt-1 text-3xl font-bold tracking-tight text-balance text-slate-900 sm:text-4xl"
      >
        {{ heading() }}
      </h1>
      <div class="mt-4 max-w-3xl space-y-3 text-lg leading-relaxed text-slate-700">
        <ng-content />
      </div>
    </header>
  `,
})
export class PageHeader {
  /** The page's single <h1>. */
  readonly heading = input.required<string>();
  /** Optional small label above the heading, e.g. "Lab 3". */
  readonly eyebrow = input<string>();
}
