import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NAV_ITEMS } from '../../../core/layout/nav-items';

/**
 * One card per lab, generated from the same NAV_ITEMS as the side navigation (the numbers match
 * the sidebar). The whole card is clickable through the link's stretched `::after` box, while the
 * link's accessible name stays short: just the lab name.
 */
@Component({
  selector: 'app-lab-tour',
  imports: [RouterLink],
  template: `
    <ul class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      @for (lab of labs; track lab.path) {
        <li class="panel relative flex gap-4 transition-colors hover:border-violet-400 hover:bg-violet-50">
          <span
            aria-hidden="true"
            class="grid size-9 shrink-0 place-items-center rounded-lg bg-violet-100 font-mono text-sm font-semibold text-violet-900"
            >{{ lab.number }}</span
          >
          <div class="min-w-0">
            <h3 class="font-semibold text-slate-900">
              <a [routerLink]="lab.path" class="after:absolute after:inset-0 after:rounded-xl hover:underline">{{
                lab.label
              }}</a>
            </h3>
            <p class="mt-1 text-sm leading-relaxed text-slate-700">{{ lab.description }}</p>
          </div>
        </li>
      }
    </ul>
  `,
  host: { class: 'block' },
})
export class LabTour {
  /** Every lab except this page; `number` is the item's position in the side navigation. */
  protected readonly labs = NAV_ITEMS.map((item, index) => ({ ...item, number: index })).filter(
    (item) => item.path !== '/',
  );
}
