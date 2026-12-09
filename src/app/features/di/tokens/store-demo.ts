import { Component, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { uniqueId } from '../../../shared/utils/unique-id';
import { KeyValueStore } from './key-value-store';

const NOTE_KEY = 'di-lab-note';

@Component({
  selector: 'app-store-demo',
  imports: [FormField],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: one class, two implementations</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        This page was prerendered on the server, where the factory returned the in-memory
        <code class="code-inline">KeyValueStore</code>. In your browser the same
        <code class="code-inline">inject(KeyValueStore)</code> returned the sessionStorage subclass.
        Save a note, reload the page and load it back: sessionStorage keeps it until the tab closes.
      </p>

      <div class="mt-4 max-w-md">
        <label class="field-label" [for]="inputId">Note to keep</label>
        <input class="field-input mt-1" type="text" [id]="inputId" [formField]="noteForm.note" />
      </div>
      <div class="mt-3 flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary" (click)="save()">Save note</button>
        <button type="button" class="btn btn-secondary" (click)="load()">Load note</button>
      </div>
      <p class="mt-3 text-sm text-slate-700" role="status">{{ status() }}</p>
    </div>
  `,
  host: { class: 'block' },
})
export class StoreDemo {
  /** Which subclass this is was decided by the @Service factory, not by this component. */
  private readonly store = inject(KeyValueStore);

  /** Signal Forms: the model signal is the single source of truth for the input's value. */
  private readonly model = signal({ note: 'Injected through a @Service factory' });
  protected readonly noteForm = form(this.model);

  protected readonly inputId = uniqueId('store-note');
  protected readonly status = signal('Nothing saved or loaded yet.');

  protected save(): void {
    const { note } = this.model();
    this.store.write(NOTE_KEY, note);
    this.status.set(`Saved "${note}" with ${this.store.implementation}.`);
  }

  protected load(): void {
    const note = this.store.read(NOTE_KEY);
    if (note === null) {
      this.status.set(`${this.store.implementation} has nothing saved yet. Save a note first.`);
      return;
    }
    this.noteForm.note().value.set(note);
    this.status.set(`Loaded "${note}" from ${this.store.implementation}.`);
  }
}
