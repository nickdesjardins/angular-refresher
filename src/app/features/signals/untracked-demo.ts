import { Component, computed, signal, untracked } from '@angular/core';
import { uniqueId } from '../../shared/utils/unique-id';

/**
 * untracked(): read a signal's CURRENT value without making it a dependency.
 *
 * Both computeds read `greeting` and `name`, but `snapshot` reads `name` through untracked(), so
 * typing a new name doesn't re-run it. It picks up the latest name the next time it re-runs for
 * another reason (a new greeting).
 */
@Component({
  selector: 'app-untracked-demo',
  template: `
    <div class="panel h-full">
      <h3 class="text-lg font-semibold text-slate-900">untracked(): read without depending</h3>
      <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label [for]="greetingId" class="field-label">Greeting</label>
          <input
            #greetingBox
            [id]="greetingId"
            class="field-input mt-1"
            autocomplete="off"
            [value]="greeting()"
            (input)="greeting.set(greetingBox.value)"
          />
        </div>
        <div>
          <label [for]="nameId" class="field-label">Name</label>
          <input
            #nameBox
            [id]="nameId"
            class="field-input mt-1"
            autocomplete="off"
            [value]="name()"
            (input)="name.set(nameBox.value)"
          />
        </div>
      </div>
      <dl class="mt-4 space-y-3 text-sm">
        <div class="rounded-lg border border-slate-200 p-3">
          <dt class="font-mono text-xs text-slate-700">computed(() => greeting() + name())</dt>
          <dd class="mt-1 text-lg font-semibold text-slate-900">{{ tracked() }}</dd>
        </div>
        <div class="rounded-lg border border-violet-300 bg-violet-50 p-3">
          <dt class="font-mono text-xs text-slate-700">computed(() => greeting() + untracked(name))</dt>
          <dd class="mt-1 text-lg font-semibold text-violet-900">{{ snapshot() }}</dd>
        </div>
      </dl>
      <p class="mt-3 text-sm text-slate-700">
        Type a new name: only the first line follows. Then edit the greeting: the second line
        re-runs and catches up with the latest name.
      </p>
    </div>
  `,
  host: { class: 'block' },
})
export class UntrackedDemo {
  protected readonly greeting = signal('Hello');
  protected readonly name = signal('Ada');

  protected readonly tracked = computed(() => `${this.greeting()}, ${this.name()}!`);
  /** Re-runs only when `greeting` changes: `name` is read, but not tracked. */
  protected readonly snapshot = computed(() => `${this.greeting()}, ${untracked(this.name)}!`);

  protected readonly greetingId = uniqueId('untracked-greeting');
  protected readonly nameId = uniqueId('untracked-name');
}
