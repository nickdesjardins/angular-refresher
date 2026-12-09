import { Component, ViewEncapsulation } from '@angular/core';

/**
 * ViewEncapsulation.ShadowDom: Angular renders this template into a real shadow root.
 *
 * - The page's global stylesheet (Tailwind) cannot reach inside, so this component brings its own
 *   CSS for everything, including element resets.
 * - Inherited properties (font, color) and CSS custom properties DO cross the boundary, which is
 *   how the page themes it: it sets `--shadow-accent` on the host element.
 * - The host element itself still lives in the page, so page rules that match it (Tailwind's
 *   `* { border: 0 solid; padding: 0 }` reset) win over this component's `:host` rules for normal
 *   declarations. That is why the visible frame is drawn by an inner `.frame` element.
 * - Angular also copies the styles of its other (Emulated/None) components into each shadow root,
 *   so only the global stylesheet is truly shut out (ExperimentalIsolatedShadowDom skips that copy).
 */
@Component({
  selector: 'app-shadow-scope-card',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `
    <div class="frame">
      <p class="title"><span class="swatch" aria-hidden="true"></span>Inside a shadow root</p>
      <p class="note">The page's global stylesheet (Tailwind) does not apply in here.</p>
      <p class="note text-rose-700 font-bold underline">
        This line also has class="text-rose-700 font-bold underline", but the global Tailwind
        stylesheet cannot reach it.
      </p>
      <p class="note">
        The accent arrives through <code>--shadow-accent</code>, a custom property set on the host
        element by the page. Custom properties inherit into shadow trees.
      </p>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    .frame {
      box-sizing: border-box;
      height: 100%;
      border: 2px solid var(--shadow-accent, #334155);
      border-radius: 0.75rem;
      background: #ffffff;
      padding: 1rem;
    }

    p {
      margin: 0;
    }

    .title {
      font-weight: 600;
      color: var(--shadow-accent, #334155);
    }

    .swatch {
      display: inline-block;
      width: 0.875rem;
      height: 0.875rem;
      margin-right: 0.5rem;
      border-radius: 9999px;
      vertical-align: -0.125rem;
      background: var(--shadow-accent, #334155);
    }

    .note {
      margin-top: 0.5rem;
      font-size: 0.875rem;
      line-height: 1.5;
      color: #334155;
    }

    code {
      font-family: ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace;
      font-size: 0.85em;
    }
  `,
})
export class ShadowScopeCard {}
