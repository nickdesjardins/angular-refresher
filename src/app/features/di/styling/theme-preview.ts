import { Component } from '@angular/core';

/**
 * A themeable component. Instead of letting parents reach into its template (`::ng-deep`), it
 * exposes "knobs": CSS custom properties with fallbacks, plus a host class it reacts to.
 *
 * `:host` styles the <app-theme-preview> element itself; `:host(.active)` applies only while the
 * host element has the `active` class, which the PARENT controls with `[class.active]`.
 */
@Component({
  selector: 'app-theme-preview',
  template: `
    <p class="title">Theme preview</p>
    <p class="body">
      My border, title and badge read <code>var(--accent)</code>. The outer ring comes from my
      <code>:host(.active)</code> rule.
    </p>
    <span class="badge">Accent badge</span>
  `,
  styles: `
    :host {
      display: block;
      border: 2px solid var(--accent, #334155);
      border-radius: 0.75rem;
      background: var(--accent-surface, #f8fafc);
      padding: 1rem;
      transition: box-shadow 150ms ease;
    }

    :host(.active) {
      box-shadow: 0 0 0 0.375rem var(--accent-ring, #cbd5e1);
    }

    .title {
      font-weight: 600;
      color: var(--accent, #334155);
    }

    .body {
      margin-top: 0.375rem;
      font-size: 0.875rem;
      line-height: 1.5;
      color: #1e293b;
    }

    .badge {
      display: inline-block;
      margin-top: 0.75rem;
      border-radius: 9999px;
      background: var(--accent, #334155);
      padding: 0.125rem 0.625rem;
      font-size: 0.75rem;
      font-weight: 600;
      color: #ffffff;
    }
  `,
})
export class ThemePreview {}
