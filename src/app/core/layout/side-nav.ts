import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NAV_ITEMS } from './nav-items';

/**
 * Site header + primary navigation.
 *
 * - Large screens: a sticky full-height sidebar.
 * - Small screens: a top bar with a "Menu" disclosure button (aria-expanded / aria-controls);
 *   Escape closes it and returns focus to the button.
 * - `ariaCurrentWhenActive="page"` sets aria-current on the active link, so assistive tech
 *   announces "current page", not just a colour change.
 *
 * Host listeners live in the `host` object. THEN: @HostListener('keydown.escape') on a method.
 */
@Component({
  selector: 'app-side-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header>
      <div class="flex items-center justify-between gap-3 px-5 py-4 lg:py-6">
        <a routerLink="/" class="flex items-center gap-2.5 rounded-md">
          <span
            aria-hidden="true"
            class="grid size-9 place-items-center rounded-lg bg-linear-to-br from-rose-600 via-fuchsia-700 to-violet-700 text-lg font-bold text-white"
            >A</span
          >
          <span class="leading-tight">
            <span class="block text-sm font-semibold text-slate-900">Angular 22 Refresher</span>
            <span class="block text-xs text-slate-600">Hands-on feature showcase</span>
          </span>
        </a>
        <button
          #menuButton
          type="button"
          class="btn btn-secondary lg:hidden"
          aria-controls="primary-nav"
          [attr.aria-expanded]="menuOpen()"
          (click)="menuOpen.set(!menuOpen())"
        >
          Menu
        </button>
      </div>

      <nav
        id="primary-nav"
        aria-label="Primary"
        class="px-3 pb-6 lg:block"
        [class.hidden]="!menuOpen()"
      >
        <ol class="space-y-1">
          @for (item of items; track item.path; let i = $index) {
            <li>
              <a
                [routerLink]="item.path"
                routerLinkActive="bg-violet-50 font-semibold text-violet-900!"
                [routerLinkActiveOptions]="{ exact: item.exact }"
                ariaCurrentWhenActive="page"
                class="flex items-baseline gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                (click)="menuOpen.set(false)"
              >
                <span aria-hidden="true" class="w-4 shrink-0 text-right font-mono text-xs text-slate-600">{{
                  i
                }}</span>
                <span>{{ item.label }}</span>
              </a>
            </li>
          }
        </ol>
      </nav>
    </header>
  `,
  host: {
    class:
      'block border-b border-slate-200 bg-white lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-b-0',
    '(keydown.escape)': 'closeMenu()',
  },
})
export class SideNav {
  protected readonly items = NAV_ITEMS;
  protected readonly menuOpen = signal(false);

  /** Signal-based view query. THEN: @ViewChild('menuButton') menuButton: ElementRef. */
  private readonly menuButton = viewChild.required<ElementRef<HTMLButtonElement>>('menuButton');

  protected closeMenu(): void {
    if (this.menuOpen()) {
      this.menuOpen.set(false);
      this.menuButton().nativeElement.focus();
    }
  }
}
