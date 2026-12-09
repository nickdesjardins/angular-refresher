import { Component, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';
import { ThemePreview } from './theme-preview';

interface Theme {
  readonly name: string;
  /** -700 shades: at least 4.5:1 against white and against the matching -50 surface. */
  readonly accent: string;
  readonly surface: string;
  readonly ring: string;
}

const THEMES: readonly Theme[] = [
  { name: 'Violet', accent: '#6d28d9', surface: '#f5f3ff', ring: '#ddd6fe' },
  { name: 'Teal', accent: '#0f766e', surface: '#f0fdfa', ring: '#99f6e4' },
  { name: 'Amber', accent: '#b45309', surface: '#fffbeb', ring: '#fde68a' },
  { name: 'Rose', accent: '#be123c', surface: '#fff1f2', ring: '#fecdd3' },
];

@Component({
  selector: 'app-theming-demo',
  imports: [ThemePreview],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: theme a child from the outside</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        This parent never touches the preview's internal elements. It only sets custom properties
        and one class on the preview's host element; the preview's own CSS decides what to do with
        them.
      </p>

      <div class="mt-4 flex flex-wrap items-center gap-2" role="group" [attr.aria-labelledby]="labelId">
        <span class="text-sm font-medium text-slate-800" [id]="labelId">--accent:</span>
        @for (theme of themes; track theme.name) {
          <button
            type="button"
            class="btn px-3 py-1.5"
            [class.btn-primary]="selected() === theme"
            [class.btn-secondary]="selected() !== theme"
            [attr.aria-pressed]="selected() === theme"
            (click)="selected.set(theme)"
          >
            {{ theme.name }}
          </button>
        }
      </div>
      <button
        type="button"
        class="btn mt-3 px-3 py-1.5"
        [class.btn-primary]="active()"
        [class.btn-secondary]="!active()"
        [attr.aria-pressed]="active()"
        (click)="active.set(!active())"
      >
        Put the "active" class on the host
      </button>

      <app-theme-preview
        class="mt-5"
        [class.active]="active()"
        [style.--accent]="selected().accent"
        [style.--accent-surface]="selected().surface"
        [style.--accent-ring]="selected().ring"
      />
      <p class="mt-4 font-mono text-xs leading-relaxed wrap-break-word text-slate-700">
        [class.active]={{ active() }} · [style.--accent]={{ selected().accent }} ·
        [style.--accent-surface]={{ selected().surface }} · [style.--accent-ring]={{ selected().ring }}
      </p>
    </div>
  `,
  host: { class: 'block' },
})
export class ThemingDemo {
  protected readonly themes = THEMES;
  protected readonly selected = signal<Theme>(THEMES[0]);
  protected readonly active = signal(false);
  protected readonly labelId = uniqueId('theme-accent-label');
}
