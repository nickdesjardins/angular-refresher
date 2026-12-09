import { HttpClient } from '@angular/common/http';
import { afterNextRender, Component, computed, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  ControlEvent,
  FormBuilder,
  FormControl,
  FormResetEvent,
  FormSubmittedEvent,
  PristineChangeEvent,
  ReactiveFormsModule,
  StatusChangeEvent,
  TouchedChangeEvent,
  Validators,
  ValueChangeEvent,
} from '@angular/forms';
import { filter, firstValueFrom, map, scan } from 'rxjs';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { RegistrationResponse } from '../../../core/http/api-models';
import { uniqueId } from '../../../shared/utils/unique-id';
import { ErrorList } from '../shared/error-list';
import { ErrorSummary, ErrorSummaryItem } from '../shared/error-summary';
import { BOX_CLASSES, LINE_CLASSES, NO_STATUS, StatusView, SubmitOutcome, submitStatusText } from '../shared/form-status';
import { maskSecrets, readApiFailure, REGISTRATIONS_URL } from '../shared/registration-api';
import {
  ErrorMessages,
  errorMessages,
  passwordsMatchValidator,
  usernameAvailableValidator,
  usernameFormatValidator,
} from './reactive-validators';

const MAX_SKILLS = 3;

/** Messages for the built-in validators; custom validators carry their message as the error value. */
const USERNAME_MESSAGES: ErrorMessages = {
  required: 'Choose a username.',
  minlength: 'Username must be at least 3 characters.',
};
const EMAIL_MESSAGES: ErrorMessages = {
  required: 'Enter your email address.',
  email: 'Enter an email address like name@example.com.',
};
const PASSWORD_MESSAGES: ErrorMessages = {
  required: 'Choose a password.',
  minlength: 'Password must be at least 8 characters.',
};
const CONFIRM_MESSAGES: ErrorMessages = { required: 'Type your password again to confirm it.' };
const SKILL_MESSAGES: ErrorMessages = {
  required: 'This skill is empty. Fill it in or remove it.',
  maxlength: 'Skills must be 30 characters or fewer.',
};

/** Username error keys shown by the live availability line instead of the error list. */
const ASYNC_USERNAME_KEYS = ['usernameTaken', 'usernameCheckFailed'];

interface EventRow {
  readonly id: number;
  readonly text: string;
}

/** A readable path for an event's source control: `username`, `passwords.confirm`, `skills[1]`... */
function controlPath(control: AbstractControl): string {
  const parent = control.parent;
  if (!parent) {
    return 'form';
  }
  const key = Object.entries(parent.controls).find(([, child]) => child === control)?.[0] ?? '?';
  const parentPath = parent.parent ? controlPath(parent) : '';
  if (Array.isArray(parent.controls)) {
    return `${parentPath}[${key}]`;
  }
  return parentPath ? `${parentPath}.${key}` : key;
}

function describeEvent(event: ControlEvent): string {
  const source = controlPath(event.source);
  if (event instanceof ValueChangeEvent) {
    return `ValueChangeEvent from ${source}`;
  }
  if (event instanceof StatusChangeEvent) {
    return `StatusChangeEvent: ${event.status} (from ${source})`;
  }
  if (event instanceof TouchedChangeEvent) {
    return `TouchedChangeEvent: touched = ${event.touched} (from ${source})`;
  }
  if (event instanceof PristineChangeEvent) {
    return `PristineChangeEvent: pristine = ${event.pristine} (from ${source})`;
  }
  if (event instanceof FormSubmittedEvent) {
    return 'FormSubmittedEvent';
  }
  if (event instanceof FormResetEvent) {
    return 'FormResetEvent';
  }
  return `ControlEvent from ${source}`;
}

/**
 * The same kind of sign-up form with typed Reactive Forms: the model lives in FormControl objects
 * that the class creates, validators are functions attached to each control, and the template
 * connects inputs with `formControlName`.
 *
 * Zoneless + OnPush: a control's `value`, `errors` or `touched` are plain properties, so a
 * `computed()` that reads them never updates. The template stays current anyway because the forms
 * directives cooperate: their input/blur listeners mark the view for check, and the `ng-valid` /
 * `ng-touched` classes that NgControlStatus binds on each control read internal status/touched
 * signals, so an async validator result or a `setErrors()` call re-renders the view as well.
 * To use form state in signal code (computed(), effects, signal inputs), bridge it with toSignal().
 */
@Component({
  selector: 'app-reactive-signup-form',
  imports: [ReactiveFormsModule, ErrorList, ErrorSummary],
  templateUrl: './reactive-signup-form.html',
  host: { class: 'block' },
})
export class ReactiveSignupForm {
  private readonly http = inject(HttpClient);
  private readonly log = inject(ActivityLog);
  private readonly injector = inject(Injector);
  /** `nonNullable`: every control resets to its initial value instead of null, so values are typed `string`. */
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly signupForm = this.fb.group({
    username: this.fb.control('', {
      validators: [Validators.required, Validators.minLength(3), usernameFormatValidator],
      asyncValidators: [usernameAvailableValidator()],
    }),
    email: this.fb.control('', [Validators.required, Validators.email]),
    passwords: this.fb.group(
      {
        password: this.fb.control('', [Validators.required, Validators.minLength(8)]),
        confirm: this.fb.control('', Validators.required),
      },
      { validators: passwordsMatchValidator },
    ),
    skills: this.fb.array<FormControl<string>>([]),
  });

  /** Typed access: `controls.passwords.controls.confirm` is a FormControl<string>. */
  protected readonly controls = this.signupForm.controls;

  // --- Bridges from Observables to signals, usable in computed() -------------------------------
  protected readonly status = toSignal(this.signupForm.statusChanges, { initialValue: this.signupForm.status });
  protected readonly usernameStatus = toSignal(this.controls.username.statusChanges, {
    initialValue: this.controls.username.status,
  });
  /** getRawValue() also includes disabled controls, which `value` would silently leave out. */
  protected readonly value = toSignal(this.signupForm.valueChanges.pipe(map(() => this.signupForm.getRawValue())), {
    initialValue: this.signupForm.getRawValue(),
  });
  /** `events` is one stream of every value, status, touched, pristine, submit and reset event. */
  protected readonly recentEvents = toSignal(
    this.signupForm.events.pipe(
      scan(
        (rows: readonly EventRow[], event: ControlEvent, index: number) =>
          [{ id: index, text: describeEvent(event) }, ...rows].slice(0, 6),
        [],
      ),
    ),
    { initialValue: [] },
  );

  protected readonly valueJson = computed(() => JSON.stringify(maskSecrets(this.value()), null, 2));

  protected readonly maxSkills = MAX_SKILLS;
  protected readonly usernameMessages = USERNAME_MESSAGES;
  protected readonly emailMessages = EMAIL_MESSAGES;
  protected readonly passwordMessages = PASSWORD_MESSAGES;
  protected readonly skillMessages = SKILL_MESSAGES;
  protected readonly lineClasses = LINE_CLASSES;
  protected readonly boxClasses = BOX_CLASSES;

  /** True while the POST is in flight (shown in the UI). */
  private readonly submitting = signal(false);
  /** Re-entry guard for the whole submit handler, including the wait for a pending check. */
  private handlingSubmit = false;
  /** Bumped by reset(), so a submit that was waiting for the username check can tell it is stale. */
  private resetCount = 0;
  private readonly outcome = signal<SubmitOutcome>({ kind: 'none' });
  private readonly idPrefix = uniqueId('reactive-signup');
  private readonly formElement = viewChild.required<ElementRef<HTMLFormElement>>('formElement');
  private readonly addSkillButton = viewChild.required<ElementRef<HTMLButtonElement>>('addSkillButton');

  protected readonly isSubmitting = this.submitting.asReadonly();

  protected id(part: string): string {
    return `${this.idPrefix}-${part}`;
  }

  protected describedBy(...parts: string[]): string {
    return parts.map((part) => this.id(part)).join(' ');
  }

  // The methods below read plain control properties, so they are methods rather than computed():
  // they run each time the view is checked (see the class comment for when that happens).

  /** `hasValidator()` answers "is this control required?" for the visual marker. */
  protected isRequired(control: AbstractControl): boolean {
    return control.hasValidator(Validators.required);
  }

  protected visibleErrors(control: AbstractControl, messages: ErrorMessages, skip: readonly string[] = []): string[] {
    if (!control.touched || !control.errors) {
      return [];
    }
    const shown = Object.fromEntries(Object.entries(control.errors).filter(([key]) => !skip.includes(key)));
    return errorMessages(shown, messages);
  }

  protected usernameErrors(): string[] {
    return this.visibleErrors(this.controls.username, USERNAME_MESSAGES, ASYNC_USERNAME_KEYS);
  }

  /** The mismatch error lives on the `passwords` group; show it under the confirmation input. */
  protected confirmErrors(): string[] {
    const passwords = this.controls.passwords;
    const confirm = passwords.controls.confirm;
    return confirm.touched ? [...errorMessages(confirm.errors, CONFIRM_MESSAGES), ...errorMessages(passwords.errors, {})] : [];
  }

  protected ariaInvalid(control: AbstractControl): 'true' | null {
    return control.touched && control.invalid ? 'true' : null;
  }

  protected confirmAriaInvalid(): 'true' | null {
    return this.confirmErrors().length > 0 ? 'true' : null;
  }

  /** The live line shows async verdicts while the user types; aria-invalid follows it. */
  protected usernameAriaInvalid(): 'true' | null {
    return this.usernameLine().tone === 'error' ? 'true' : this.ariaInvalid(this.controls.username);
  }

  protected usernameLine(): StatusView {
    const username = this.controls.username;
    const status = this.usernameStatus();
    if (status === 'PENDING') {
      return { tone: 'busy', text: 'Checking availability…' };
    }
    const asyncMessage: unknown = username.getError('usernameTaken') ?? username.getError('usernameCheckFailed');
    if (typeof asyncMessage === 'string') {
      return { tone: 'error', text: asyncMessage };
    }
    return status === 'VALID' ? { tone: 'success', text: `“${username.value}” is available.` } : NO_STATUS;
  }

  protected summaryItems(): ErrorSummaryItem[] {
    const kind = this.outcome().kind;
    if (kind !== 'invalid' && kind !== 'rejected') {
      return [];
    }
    const { username, email, passwords, skills } = this.controls;
    const items: ErrorSummaryItem[] = [];
    const add = (messages: string[], idPart: string) =>
      messages.forEach((message) => items.push({ message, focus: () => this.focusById(idPart) }));
    add(errorMessages(username.errors, USERNAME_MESSAGES), 'username');
    add(errorMessages(email.errors, EMAIL_MESSAGES), 'email');
    add(errorMessages(passwords.controls.password.errors, PASSWORD_MESSAGES), 'password');
    add(
      [...errorMessages(passwords.controls.confirm.errors, CONFIRM_MESSAGES), ...errorMessages(passwords.errors, {})],
      'confirm',
    );
    skills.controls.forEach((skill, index) =>
      add(
        errorMessages(skill.errors, SKILL_MESSAGES).map((message) => `Skill ${index + 1}: ${message}`),
        `skill-${index}`,
      ),
    );
    return items;
  }

  protected submitStatus(): StatusView {
    return submitStatusText(this.submitting(), this.outcome(), this.summaryItems().length > 0);
  }

  protected addSkill(): void {
    const skills = this.controls.skills;
    if (skills.length >= MAX_SKILLS) {
      return;
    }
    skills.push(this.fb.control('', [Validators.required, Validators.maxLength(30)]));
    const index = skills.length - 1;
    this.afterRender(() => this.focusById(`skill-${index}`));
  }

  protected removeSkill(index: number): void {
    const skills = this.controls.skills;
    skills.removeAt(index);
    const remaining = skills.length;
    this.afterRender(() => {
      if (remaining === 0) {
        this.addSkillButton().nativeElement.focus();
      } else {
        this.focusById(`skill-${Math.min(index, remaining - 1)}`);
      }
    });
  }

  protected reset(): void {
    if (this.submitting()) {
      // aria-disabled while the POST runs, so a 409 never lands on a form that was emptied meanwhile.
      // (Before the POST, while submit() waits for the username check, Reset cancels the submit.)
      return;
    }
    this.resetCount += 1;
    this.controls.skills.clear();
    // reset() restores the initial values (thanks to nonNullable) and clears touched/dirty.
    this.signupForm.reset();
    this.outcome.set({ kind: 'reset' });
    this.log.add('forms', 'Reactive form: reset() restored the initial values.');
  }

  /** (ngSubmit) handler. Unlike Signal Forms' submit(), every step here is written by hand. */
  protected async submit(): Promise<void> {
    if (this.handlingSubmit) {
      return;
    }
    this.handlingSubmit = true;
    const resetCountAtStart = this.resetCount;
    try {
      if (this.signupForm.pending) {
        // Wait for the username check: its late result would overwrite a server error set later.
        await firstValueFrom(this.signupForm.statusChanges.pipe(filter((status) => status !== 'PENDING')));
        if (this.resetCount !== resetCountAtStart) {
          // Reset was pressed meanwhile (its status change is what ended the wait): nothing left to submit.
          return;
        }
      }
      if (this.signupForm.invalid) {
        this.signupForm.markAllAsTouched();
        this.outcome.set({ kind: 'invalid' });
        this.log.add('forms', 'Reactive form: invalid, so markAllAsTouched() reveals every error.', 'warn');
        this.afterRender(() => this.focusFirstInvalid());
        return;
      }
      await this.register();
    } finally {
      this.handlingSubmit = false;
    }
  }

  private async register(): Promise<void> {
    const { username, email, passwords, skills } = this.signupForm.getRawValue();
    this.submitting.set(true);
    try {
      const created = await firstValueFrom(
        this.http.post<RegistrationResponse>(REGISTRATIONS_URL, {
          username,
          email,
          password: passwords.password,
          skills: skills.map((skill) => skill.trim()),
        }),
      );
      this.outcome.set({ kind: 'created', id: created.id, username: created.username });
      this.log.add('forms', `Reactive form: account ${created.id} created.`, 'success');
    } catch (error: unknown) {
      const failure = readApiFailure(error);
      if (failure.field === 'username' && (failure.status === 409 || failure.status === 422)) {
        // setErrors() replaces the control's errors until its next validation run (its next edit).
        this.controls.username.setErrors({ server: failure.message });
        this.controls.username.markAsTouched();
        this.outcome.set({ kind: 'rejected', message: failure.message });
        this.log.add('forms', `Reactive form: ${failure.status} from the server, set on the username control.`, 'error');
        this.afterRender(() => this.focusById('username'));
      } else {
        this.outcome.set({ kind: 'failed', message: failure.message });
        this.log.add('forms', `Reactive form: submission failed (${failure.message})`, 'error');
      }
    } finally {
      this.submitting.set(false);
    }
  }

  private focusById(idPart: string): void {
    this.formElement().nativeElement.ownerDocument.getElementById(this.id(idPart))?.focus();
  }

  /** The first input marked aria-invalid, in DOM order, is the first field to fix. */
  private focusFirstInvalid(): void {
    this.formElement().nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }

  private afterRender(callback: () => void): void {
    afterNextRender(callback, { injector: this.injector });
  }
}
