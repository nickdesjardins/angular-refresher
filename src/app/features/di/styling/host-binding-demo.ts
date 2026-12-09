import { Component, signal } from '@angular/core';
import { ToggleChip } from './toggle-chip';

@Component({
  selector: 'app-host-binding-demo',
  imports: [ToggleChip],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: a directive that binds to its host</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        Each chip below is a plain <code class="code-inline">&lt;span appToggleChip&gt;</code>. The
        directive adds the role, tab stop, <code class="code-inline">aria-pressed</code>, the
        <code class="code-inline">is-active</code> class and the click/Enter/Space listeners. Use the
        mouse or Tab to a chip and press Enter or Space.
      </p>

      <div class="mt-4 flex flex-wrap gap-2" role="group" aria-label="Text style">
        <span appToggleChip [(pressed)]="bold">Bold</span>
        <span appToggleChip [(pressed)]="italic">Italic</span>
        <span appToggleChip [(pressed)]="underline">Underline</span>
      </div>

      <p
        class="mt-4 rounded-lg bg-slate-50 p-4 text-lg text-slate-900"
        [class.font-bold]="bold()"
        [class.italic]="italic()"
        [class.underline]="underline()"
      >
        The host object is now preferred over &#64;HostBinding and &#64;HostListener.
      </p>
    </div>
  `,
  styles: `
    /*
     * .toggle-chip and .is-active are added by the directive's host bindings, but the chips are
     * elements of THIS template, so this component's (emulated) styles apply to them.
     */
    .toggle-chip {
      display: inline-flex;
      align-items: center;
      gap: 0.375rem;
      cursor: pointer;
      user-select: none;
      border: 1px solid #64748b;
      border-radius: 9999px;
      background: #ffffff;
      padding: 0.375rem 0.875rem;
      font-size: 0.875rem;
      font-weight: 500;
      color: #1e293b;
    }

    .toggle-chip:hover {
      background: #f1f5f9;
    }

    .toggle-chip.is-active {
      border-color: #6d28d9;
      background: #6d28d9;
      color: #ffffff;
    }

    .toggle-chip.is-active:hover {
      background: #5b21b6;
    }

    /* A non-colour cue for the pressed state; the alt text after "/" keeps it out of the name. */
    .toggle-chip.is-active::before {
      content: '✓';
      content: '✓' / '';
    }
  `,
  host: { class: 'block' },
})
export class HostBindingDemo {
  protected readonly bold = signal(true);
  protected readonly italic = signal(false);
  protected readonly underline = signal(false);
}
