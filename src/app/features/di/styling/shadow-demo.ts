import { Component, signal } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';
import { ShadowScopeCard } from './shadow-scope-card';

const ACCENTS = [
  { name: 'Slate', value: '#334155' },
  { name: 'Violet', value: '#6d28d9' },
  { name: 'Teal', value: '#0f766e' },
  { name: 'Rose', value: '#be123c' },
] as const;

/**
 * The shadow card sits in a @defer block on purpose: the server cannot create shadow roots, so it
 * would prerender the card as an Emulated component (light DOM, where Tailwind DOES apply), which
 * is not the DOM the browser builds for it. Deferring keeps the card out of the server HTML
 * entirely, so the browser creates it once, with a real shadow root.
 */
@Component({
  selector: 'app-shadow-demo',
  imports: [ShadowScopeCard],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: real isolation with Shadow DOM</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        The same three Tailwind classes are used on both sides. Pick an accent: the page sets it on
        the shadow host with <code class="code-inline">[style.--shadow-accent]</code>, and the card's
        own CSS reads it with <code class="code-inline">var()</code>.
      </p>

      <div class="mt-4 flex flex-wrap items-center gap-2" role="group" [attr.aria-labelledby]="labelId">
        <span class="text-sm font-medium text-slate-800" [id]="labelId">Accent on the host:</span>
        @for (option of accents; track option.name) {
          <button
            type="button"
            class="btn px-3 py-1.5"
            [class.btn-primary]="accent() === option.value"
            [class.btn-secondary]="accent() !== option.value"
            [attr.aria-pressed]="accent() === option.value"
            (click)="accent.set(option.value)"
          >
            {{ option.name }}
          </button>
        }
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="rounded-xl border-2 border-slate-300 p-4">
          <p class="font-semibold text-slate-900">Light DOM (this page)</p>
          <p class="mt-2 text-sm font-bold text-rose-700 underline">
            class="text-rose-700 font-bold underline" works here.
          </p>
        </div>
        @defer (on viewport; prefetch on idle) {
          <app-shadow-scope-card [style.--shadow-accent]="accent()" />
        } @placeholder {
          <div class="rounded-xl border-2 border-dashed border-slate-400 p-4 text-sm text-slate-700">
            The Shadow DOM card is created in your browser when it scrolls into view.
          </div>
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class ShadowDemo {
  protected readonly accents = ACCENTS;
  protected readonly accent = signal<string>(ACCENTS[1].value);
  protected readonly labelId = uniqueId('shadow-accent-label');
}
