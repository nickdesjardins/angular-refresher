import { HttpClient } from '@angular/common/http';
import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import {
  FieldTree,
  form,
  FormField,
  FormRoot,
  ReadonlyFieldTree,
  TreeValidationResult,
} from '@angular/forms/signals';
import { firstValueFrom } from 'rxjs';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { RegistrationResponse } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';
import { ErrorSummary, ErrorSummaryItem } from '../shared/error-summary';
import {
  BOX_CLASSES,
  LINE_CLASSES,
  NO_STATUS,
  StatusView,
  SubmitOutcome,
  submitStatusText,
} from '../shared/form-status';
import { readApiFailure, REGISTRATIONS_URL } from '../shared/registration-api';
import { errorText, FieldErrors } from './field-errors';
import { FieldStateInspector } from './field-state-inspector';
import {
  createEmptyRegistration,
  createExampleRegistration,
  MAX_SKILLS,
  PLANS,
  RegistrationModel,
  registrationErrorsFor,
  registrationSchema,
  toRegistrationRequest,
  USERNAME_CHECK_FAILED,
  USERNAME_TAKEN,
} from './registration-schema';

/** Error kinds the username's live status line announces (FieldErrors skips them to avoid repeats). */
const ASYNC_USERNAME_KINDS: readonly string[] = [USERNAME_TAKEN, USERNAME_CHECK_FAILED];

/**
 * The Signal Forms registration demo. The component holds no form logic of its own: rules live in
 * `registrationSchema`, state lives in the FieldTree, and the template binds `[formField]`.
 * What is left here is UI behaviour: the submit action, focus management and status messages.
 */
@Component({
  selector: 'app-signal-registration-form',
  imports: [FormRoot, FormField, FieldErrors, ErrorSummary, FieldStateInspector],
  templateUrl: './signal-registration-form.html',
  host: { class: 'block' },
})
export class SignalRegistrationForm {
  private readonly http = inject(HttpClient);
  private readonly log = inject(ActivityLog);
  private readonly injector = inject(Injector);

  /** The single source of truth: plain data in a plain signal. */
  protected readonly model = signal(createEmptyRegistration());

  /**
   * `form()` wraps the model in a FieldTree and applies the schema. The `submission` options are
   * used by `[formRoot]`: on submit it marks every field touched, then calls `action` unless the
   * form is invalid (a still-pending async check does not block it), and `onInvalid` otherwise.
   * `name` prefixes each input's `name` attribute.
   */
  protected readonly registration = form(this.model, registrationSchema, {
    name: 'registration',
    submission: {
      action: (registration) => this.register(registration),
      onInvalid: (registration) => this.showProblems(registration),
    },
  });

  protected readonly plans = PLANS;
  protected readonly maxSkills = MAX_SKILLS;
  protected readonly asyncUsernameKinds = ASYNC_USERNAME_KINDS;
  protected readonly lineClasses = LINE_CLASSES;
  protected readonly boxClasses = BOX_CLASSES;

  private readonly outcome = signal<SubmitOutcome>({ kind: 'none' });
  private readonly idPrefix = uniqueId('signup');
  private readonly addSkillButton = viewChild.required<ElementRef<HTMLButtonElement>>('addSkillButton');

  protected readonly skillCount = computed(() => this.registration.skills().value().length);

  /** The username's live line: pending → "Checking…", then the async check's verdict. */
  protected readonly usernameStatus = computed<StatusView>(() => {
    const username = this.registration.username();
    if (username.pending()) {
      return { tone: 'busy', text: 'Checking availability…' };
    }
    const asyncError = username.errors().find((error) => ASYNC_USERNAME_KINDS.includes(error.kind));
    if (asyncError) {
      return { tone: 'error', text: errorText(asyncError) };
    }
    if (username.valid()) {
      return { tone: 'success', text: `“${username.value()}” is available.` };
    }
    return NO_STATUS;
  });

  /** The live line shows async verdicts while the user types; aria-invalid follows it. */
  protected readonly usernameAriaInvalid = computed(() =>
    this.usernameStatus().tone === 'error' ? 'true' : this.ariaInvalid(this.registration.username),
  );

  protected readonly usernameCheckFailed = computed(
    () => this.registration.username().getError(USERNAME_CHECK_FAILED) !== undefined,
  );

  /** Shown after a blocked or rejected submit, and updated live while the user fixes things. */
  protected readonly summaryItems = computed<readonly ErrorSummaryItem[]>(() => {
    const kind = this.outcome().kind;
    if (kind !== 'invalid' && kind !== 'rejected') {
      return [];
    }
    // errorSummary() collects the errors of the whole tree, in the order the controls appear.
    return this.registration()
      .errorSummary()
      .map((error) => ({ message: errorText(error), focus: () => error.fieldTree().focusBoundControl() }));
  });

  /** Text of the polite live region under the buttons. `submitting()` is true while the action runs. */
  protected readonly submitStatus = computed(() =>
    submitStatusText(
      this.registration().submitting(),
      this.outcome(),
      this.registration().errorSummary().length > 0,
    ),
  );

  protected id(part: string): string {
    return `${this.idPrefix}-${part}`;
  }

  protected describedBy(...parts: string[]): string {
    return parts.map((part) => this.id(part)).join(' ');
  }

  /**
   * `[formField]` sets name, required, disabled, min/max... on the input, but no ARIA state.
   * Mirror the "show errors" rule (touched and invalid) so assistive tech hears the same thing.
   */
  protected ariaInvalid(field: ReadonlyFieldTree<unknown>): 'true' | null {
    const state = field();
    return state.touched() && state.invalid() ? 'true' : null;
  }

  protected retryUsernameCheck(): void {
    const username = this.registration.username();
    // reloadValidation() re-runs the field's async rules. The field turns pending, which removes
    // this button, so focus goes back to the input rather than being lost.
    username.reloadValidation();
    username.focusBoundControl();
  }

  protected fillExample(): void {
    if (this.registration().submitting()) {
      // aria-disabled while the POST runs: the server's answer (a 409 on the username, say) must
      // land on the data that was sent, not on a form that has been replaced in the meantime.
      return;
    }
    this.model.set(createExampleRegistration());
    this.outcome.set({ kind: 'none' });
    this.log.add('forms', 'Signal form: model.set() replaced the whole model and every bound input followed.');
  }

  protected reset(): void {
    if (this.registration().submitting()) {
      return; // aria-disabled while the POST runs (see fillExample)
    }
    // reset() clears touched/dirty but leaves the data alone; the model signal is reset separately.
    this.model.set(createEmptyRegistration());
    this.registration().reset();
    this.outcome.set({ kind: 'reset' });
    this.log.add('forms', 'Signal form: model.set() restored empty values and reset() cleared touched/dirty.');
  }

  protected addSkill(): void {
    const index = this.skillCount();
    if (index >= MAX_SKILLS) {
      return;
    }
    this.model.update((model) => ({ ...model, skills: [...model.skills, ''] }));
    // Only a bound control marks a field dirty by itself; this button changes the model directly.
    this.registration.skills().markAsDirty();
    this.afterRender(() => this.registration.skills[index]?.().focusBoundControl());
  }

  protected removeSkill(index: number): void {
    // Signal Forms tracks the items of a primitive array (string[]) by index: after this removal the
    // later values shift down one place, but each index keeps its touched/dirty state. Items that
    // are objects are tracked by identity instead, so their state moves with them.
    this.model.update((model) => ({ ...model, skills: model.skills.filter((_, i) => i !== index) }));
    this.registration.skills().markAsDirty();
    const remaining = this.skillCount();
    // The focused Remove button may be gone: move focus somewhere predictable.
    this.afterRender(() => {
      if (remaining === 0) {
        this.addSkillButton().nativeElement.focus();
      } else {
        this.registration.skills[Math.min(index, remaining - 1)]?.().focusBoundControl();
      }
    });
  }

  /**
   * The submission action. Its return value is the server-side validation result: errors returned
   * here are attached to fields (and cleared as soon as the user edits that field).
   * It must never throw, so every failure is handled inside.
   */
  private async register(registration: FieldTree<RegistrationModel>): Promise<TreeValidationResult> {
    const request = toRegistrationRequest(registration().value());
    // Not necessarily valid(): a username check that is still pending does not block the action.
    this.log.add('forms', `Signal form: invalid() is false, so the action runs and posts “${request.username}”.`);
    try {
      const created = await firstValueFrom(this.http.post<RegistrationResponse>(REGISTRATIONS_URL, request));
      this.outcome.set({ kind: 'created', id: created.id, username: created.username });
      this.log.add('forms', `Signal form: account ${created.id} created.`, 'success');
      return undefined;
    } catch (error: unknown) {
      const failure = readApiFailure(error);
      const usernameError = registrationErrorsFor(error, registration);
      if (usernameError) {
        this.outcome.set({ kind: 'rejected', message: failure.message });
        this.log.add('forms', `Signal form: ${failure.status} from the server, mapped onto the username field.`, 'error');
        this.afterRender(() => registration.username().focusBoundControl());
        return usernameError;
      }
      // An outage is not a validation problem. Returned without a fieldTree it would land on the
      // root and keep the whole form invalid (blocking a retry) until some value changes, so it is
      // reported through our own status instead.
      this.outcome.set({ kind: 'failed', message: failure.message });
      this.log.add('forms', `Signal form: submission failed (${failure.message})`, 'error');
      return undefined;
    }
  }

  /** onInvalid: submit() has already marked every field as touched, so all errors are now visible. */
  private showProblems(registration: FieldTree<RegistrationModel>): void {
    const errors = registration().errorSummary();
    this.outcome.set({ kind: 'invalid' });
    this.log.add('forms', `Signal form: not submitted, ${errors.length} error(s). Focus moves to the first one.`, 'warn');
    const first = errors[0];
    if (first) {
      // Wait for the render that shows the error texts, so they are read out with the field.
      this.afterRender(() => first.fieldTree().focusBoundControl());
    }
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }
}
