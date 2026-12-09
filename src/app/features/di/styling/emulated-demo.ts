import { Component, signal, viewChild } from '@angular/core';
import { ScopeAttributes } from './scope-attributes';
import { ScopeCardA } from './scope-card-a';
import { ScopeCardB } from './scope-card-b';

interface ScopeRow extends ScopeAttributes {
  readonly component: string;
}

@Component({
  selector: 'app-emulated-demo',
  imports: [ScopeCardA, ScopeCardB],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: same class name, no clash</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        Both cards put <code class="code-inline">class="card"</code> on their root element and both
        stylesheets define a <code class="code-inline">.card</code> rule. Each rule styles only its
        own component, and neither touches the rest of this page.
      </p>

      <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <app-scope-card-a />
        <app-scope-card-b />
      </div>

      <button type="button" class="btn btn-secondary mt-4" (click)="reveal()">
        Reveal the generated attributes
      </button>
      <p class="mt-3 text-sm text-slate-700" role="status">{{ status() }}</p>

      @if (rows().length > 0) {
        <table class="mt-3 w-full table-fixed border-collapse text-left text-sm">
          <caption class="sr-only">
            Attributes added by emulated view encapsulation
          </caption>
          <thead>
            <tr class="border-b border-slate-300 text-slate-900">
              <th scope="col" class="py-2 pr-3 font-semibold">Component</th>
              <th scope="col" class="py-2 pr-3 font-semibold">Its host element gets</th>
              <th scope="col" class="py-2 pr-3 font-semibold">Its template's elements get</th>
              <th scope="col" class="py-2 font-semibold">So .card is compiled to</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.component) {
              <tr class="border-b border-slate-200 align-top">
                <th scope="row" class="py-2 pr-3 font-medium text-slate-900">{{ row.component }}</th>
                <td class="py-2 pr-3 font-mono text-xs break-all text-slate-800">
                  {{ row.hostAttribute ?? 'none' }}
                </td>
                <td class="py-2 pr-3 font-mono text-xs break-all text-slate-800">
                  {{ row.contentAttribute ?? 'none' }}
                </td>
                <td class="py-2 font-mono text-xs break-all text-slate-800">
                  .card[{{ row.contentAttribute ?? '?' }}]
                </td>
              </tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  host: { class: 'block' },
})
export class EmulatedDemo {
  private readonly cardA = viewChild.required(ScopeCardA);
  private readonly cardB = viewChild.required(ScopeCardB);

  protected readonly rows = signal<readonly ScopeRow[]>([]);
  protected readonly status = signal('');

  /** Reads the real DOM, so it only ever runs in the browser (a click handler). */
  protected reveal(): void {
    const rows: ScopeRow[] = [
      { component: 'ScopeCardA', ...this.cardA().scopeAttributes() },
      { component: 'ScopeCardB', ...this.cardB().scopeAttributes() },
    ];
    this.rows.set(rows);
    const [a, b] = rows;
    this.status.set(
      a.contentAttribute !== null && a.contentAttribute !== b.contentAttribute
        ? 'Each component got its own attribute, so each compiled .card rule only matches its own elements.'
        : 'No emulated attributes found. Is this component using another encapsulation mode?',
    );
  }
}
