import { Component, computed, input } from '@angular/core';
import { FieldTree, ReadonlyFieldTree } from '@angular/forms/signals';
import { uniqueId } from '../../../shared/utils/unique-id';
import { isSecretKey, maskSecret, maskSecrets } from '../shared/registration-api';
import { RegistrationModel } from './registration-schema';

interface InspectorRow {
  readonly path: string;
  readonly value: string;
  readonly flags: readonly { readonly name: string; readonly on: boolean }[];
  readonly logic: string;
  readonly errors: string;
}

const FIELD_KEYS = [
  'username',
  'email',
  'password',
  'confirmPassword',
  'age',
  'plan',
  'teamSize',
  'skills',
  'newsletter',
] as const satisfies readonly (keyof RegistrationModel)[];

/** The state signals every field exposes, in the order of the table columns. */
const FLAG_NAMES = ['valid', 'invalid', 'pending', 'touched', 'dirty'] as const;

function describeValue(key: string, value: unknown): string {
  const shown = isSecretKey(key) && typeof value === 'string' ? maskSecret(value) : maskSecrets(value);
  return JSON.stringify(shown) ?? 'undefined';
}

function toRow(path: string, key: string, field: ReadonlyFieldTree<unknown>): InspectorRow {
  // Calling a field returns its FieldState; every member read below is a signal, so the
  // computed() that calls toRow() re-runs only when one of them changes.
  const state = field();
  const logic = [
    state.required() ? 'required' : '',
    state.hidden() ? 'hidden' : '',
    state.disabled() ? 'disabled' : '',
    state.readonly() ? 'readonly' : '',
  ].filter((flag) => flag !== '');
  return {
    path,
    value: describeValue(key, state.value()),
    flags: FLAG_NAMES.map((name) => ({ name, on: state[name]() })),
    logic: logic.join(', ') || '—',
    errors: state.errors().map((error) => error.kind).join(', ') || '—',
  };
}

/**
 * A live view of the FieldState signals behind the registration form. Nothing here subscribes to
 * anything: the template reads signals, so Angular re-renders exactly when they change.
 */
@Component({
  selector: 'app-field-state-inspector',
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live field state</h3>
      <p class="mt-1 text-sm text-slate-700">
        Each row reads the <code class="code-inline">FieldState</code> of one field. Watch
        <code class="code-inline">pending()</code> while the username is being checked: during that time a field is
        neither <code class="code-inline">valid()</code> nor <code class="code-inline">invalid()</code>.
      </p>
      <div
        class="mt-4 overflow-x-auto rounded-lg border border-slate-200"
        tabindex="0"
        role="region"
        [attr.aria-labelledby]="captionId"
      >
        <table class="w-full min-w-4xl text-left text-sm">
          <caption [id]="captionId" class="sr-only">Signal form field state, updated live</caption>
          <thead class="bg-slate-50 text-slate-800">
            <tr>
              <th scope="col" class="px-3 py-2 font-semibold">Field</th>
              <th scope="col" class="px-3 py-2 font-semibold">value()</th>
              @for (name of flagNames; track name) {
                <th scope="col" class="px-3 py-2 font-semibold">{{ name }}()</th>
              }
              <th scope="col" class="px-3 py-2 font-semibold">Logic</th>
              <th scope="col" class="px-3 py-2 font-semibold">errors() kinds</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 font-mono text-xs">
            @for (row of rows(); track row.path) {
              <tr>
                <th scope="row" class="px-3 py-1.5 font-semibold text-slate-900">{{ row.path }}</th>
                <td class="max-w-56 truncate px-3 py-1.5 text-slate-800" [attr.title]="row.value">{{ row.value }}</td>
                @for (flag of row.flags; track flag.name) {
                  <td class="px-3 py-1.5" [class]="flag.on ? 'font-semibold text-slate-900' : 'text-slate-600'">
                    {{ flag.on }}
                  </td>
                }
                <td class="px-3 py-1.5 text-slate-800">{{ row.logic }}</td>
                <td class="px-3 py-1.5" [class]="row.errors === '—' ? 'text-slate-600' : 'text-rose-800'">
                  {{ row.errors }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="mt-4 text-sm text-slate-700">
        On the root (child fields inherit it): <code class="code-inline">submitting() = {{ registration()().submitting() }}</code>
      </p>
      <p [id]="modelCaptionId" class="mt-2 text-sm text-slate-700">
        The model signal itself (passwords masked). The form never copies it: inputs write straight into it.
      </p>
      <pre
        role="region"
        [attr.aria-labelledby]="modelCaptionId"
        tabindex="0"
        class="mt-2 max-h-80 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100"
      ><code>{{ modelJson() }}</code></pre>
    </div>
  `,
  host: { class: 'block' },
})
export class FieldStateInspector {
  readonly registration = input.required<FieldTree<RegistrationModel>>();

  protected readonly captionId = uniqueId('field-state-caption');
  protected readonly modelCaptionId = uniqueId('model-json-caption');
  protected readonly flagNames = FLAG_NAMES;

  protected readonly rows = computed(() => {
    const registration = this.registration();
    const rows: InspectorRow[] = [toRow('(root)', 'root', registration)];
    for (const key of FIELD_KEYS) {
      rows.push(toRow(key, key, registration[key]));
      if (key === 'skills') {
        // Array fields are iterable: each item is a FieldTree with its own state.
        [...registration.skills].forEach((skill, index) => rows.push(toRow(`skills[${index}]`, key, skill)));
      }
    }
    return rows;
  });

  protected readonly modelJson = computed(() =>
    JSON.stringify(maskSecrets(this.registration()().value()), null, 2),
  );
}
