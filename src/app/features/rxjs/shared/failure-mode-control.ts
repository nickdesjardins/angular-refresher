import { Component, inject } from '@angular/core';
import { FailureMode, HttpLabSettings } from '../../../core/http/http-lab-settings';
import { uniqueId } from '../../../shared/utils/unique-id';

interface FailureOption {
  readonly value: FailureMode;
  readonly label: string;
  readonly detail: string;
}

const FAILURE_OPTIONS: readonly FailureOption[] = [
  { value: 'off', label: 'Off', detail: 'Requests behave normally.' },
  {
    value: 'once',
    label: 'Fail the next request',
    detail:
      'One 503. The retry interceptor repeats failed GETs once, so the UI usually recovers: look for the failure and the retry in the activity log.',
  },
  {
    value: 'always',
    label: 'Fail every request',
    detail:
      'Every attempt gets a 503, the retry fails too, and the error reaches the UI. Switch back to Off when you are done.',
  },
];

/**
 * Radio group bound to the app-wide `HttpLabSettings.failureMode` signal, which the fake backend
 * interceptor reads on every request. There is no form model here: the signal in the root
 * service IS the state, and each radio just reads and writes it.
 */
@Component({
  selector: 'app-failure-mode-control',
  template: `
    <div class="panel">
      <fieldset [attr.aria-describedby]="hintId">
        <legend class="font-semibold text-slate-900">Simulated server failures</legend>
        <p class="field-hint" [id]="hintId">
          Shared by every lab: the fake backend reads it from the root
          <code class="code-inline">HttpLabSettings</code> service, so it also applies on other pages.
        </p>
        <div class="mt-3 space-y-3">
          @for (option of options; track option.value) {
            <div class="flex items-start gap-2.5">
              <input
                type="radio"
                class="mt-0.5 size-4 shrink-0 accent-violet-700"
                [id]="option.id"
                [name]="groupName"
                [value]="option.value"
                [checked]="settings.failureMode() === option.value"
                (change)="settings.failureMode.set(option.value)"
              />
              <label class="text-sm text-slate-800" [for]="option.id">
                <span class="font-medium">{{ option.label }}</span>
                <span class="block text-slate-600">{{ option.detail }}</span>
              </label>
            </div>
          }
        </div>
      </fieldset>
    </div>
  `,
  host: { class: 'block' },
})
export class FailureModeControl {
  protected readonly settings = inject(HttpLabSettings);
  protected readonly hintId = uniqueId('failure-mode-hint');
  protected readonly groupName = uniqueId('failure-mode');

  /** Ids are per instance, so two copies of this control on one page never collide. */
  protected readonly options = FAILURE_OPTIONS.map((option) => ({
    ...option,
    id: uniqueId(`failure-${option.value}`),
  }));
}
