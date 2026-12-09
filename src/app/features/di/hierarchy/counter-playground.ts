import { Component, signal } from '@angular/core';
import { CounterPanel } from './counter-panel';
import { NearestCounter } from './nearest-counter';

const PANEL_NAMES = ['A', 'B', 'C', 'D'] as const;
type PanelName = (typeof PANEL_NAMES)[number];

/**
 * Root singleton vs component-scoped instances, side by side. Adding a panel creates a new
 * ScopedCounter; removing one destroys it. The RootCounter outlives them all.
 */
@Component({
  selector: 'app-counter-playground',
  imports: [CounterPanel, NearestCounter],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: one root instance, one instance per panel</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        Press the +1 buttons. RootCounter shows the same number in every panel and its count changes
        everywhere at once. Each panel's ScopedCounter has its own number and count, and the nested
        child inside a panel shares that panel's instance. Add or remove panels and watch
        component-scoped instances being created and destroyed in the DI events log.
      </p>

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" class="btn btn-secondary" (click)="addPanel()">Add a panel</button>
        <button type="button" class="btn btn-secondary" (click)="removePanel()">
          Remove the last panel
        </button>
        <p class="text-sm text-slate-700" role="status">{{ status() }}</p>
      </div>

      <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        @for (name of panels(); track name) {
          <app-counter-panel [name]="name" />
        } @empty {
          <p class="text-sm text-slate-600">No panels. Add one to create a fresh ScopedCounter.</p>
        }
      </div>

      <app-nearest-counter class="mt-4" where="Outside every panel (no ScopedCounter above it)" />
    </div>
  `,
  host: { class: 'block' },
})
export class CounterPlayground {
  protected readonly panels = signal<readonly PanelName[]>(['A', 'B']);
  protected readonly status = signal('Two panels, two ScopedCounter instances.');

  protected addPanel(): void {
    const next = PANEL_NAMES.find((name) => !this.panels().includes(name));
    if (!next) {
      this.status.set(`${PANEL_NAMES.length} panels is the limit for this demo.`);
      return;
    }
    this.panels.update((names) => [...names, next]);
    this.status.set(`Added panel ${next}: Angular created a new ScopedCounter for it.`);
  }

  protected removePanel(): void {
    const names = this.panels();
    const removed = names.at(-1);
    if (!removed) {
      this.status.set('There is no panel to remove.');
      return;
    }
    this.panels.set(names.slice(0, -1));
    this.status.set(`Removed panel ${removed}: its ScopedCounter was destroyed with it.`);
  }
}
