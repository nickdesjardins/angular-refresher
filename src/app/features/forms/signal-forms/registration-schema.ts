import {
  applyEach,
  applyWhen,
  disabled,
  email,
  FieldTree,
  hidden,
  max,
  maxLength,
  min,
  minLength,
  pattern,
  required,
  schema,
  validate,
  validateHttp,
  validateTree,
  ValidationError,
} from '@angular/forms/signals';
import { UsernameAvailability } from '../../../core/http/api-models';
import { readApiFailure, USERNAME_CHECK_DEBOUNCE_MS, usernameUrl } from '../shared/registration-api';

export type Plan = 'free' | 'pro' | 'team';

/**
 * The form model is plain data in a plain signal. Signal Forms keeps no copy of it: `form(model)`
 * reads from this signal and writes every edit back into it (as a new object, never by mutation),
 * so the signal stays the single source of truth.
 */
export interface RegistrationModel {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  /** `null` while empty: a number input bound to `number | null` maps '' to null. */
  age: number | null;
  plan: Plan;
  /** Only relevant (and only rendered) for the team plan. */
  teamSize: number | null;
  skills: string[];
  newsletter: boolean;
}

export const PLANS: readonly { readonly value: Plan; readonly label: string; readonly detail: string }[] = [
  { value: 'free', label: 'Free', detail: 'For learning. Age 13+.' },
  { value: 'pro', label: 'Pro', detail: 'Paid: the account holder must be 18+.' },
  { value: 'team', label: 'Team', detail: 'Paid, 18+, and asks how many people are on the team.' },
];

export const MAX_SKILLS = 5;

/** Error kinds produced by the async username check (shown in their own live status line). */
export const USERNAME_TAKEN = 'usernameTaken';
export const USERNAME_CHECK_FAILED = 'usernameCheckFailed';

/** A fresh object every time, so resetting never shares state with a previous run. */
export function createEmptyRegistration(): RegistrationModel {
  return {
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: null,
    plan: 'free',
    teamSize: null,
    skills: [],
    newsletter: false,
  };
}

/** A valid registration, used by the "Fill with example data" button: one model.set() updates every input. */
export function createExampleRegistration(): RegistrationModel {
  return {
    username: 'ada-lovelace',
    email: 'ada@example.com',
    password: 'engine1843',
    confirmPassword: 'engine1843',
    age: 36,
    plan: 'team',
    teamSize: 4,
    skills: ['signals', 'signal forms'],
    newsletter: true,
  };
}

/**
 * All validation and conditional logic, declared once. `schema()` turns the function into a
 * reusable Schema object, and `form(model, registrationSchema)` applies it.
 *
 * The function itself is not reactive: it runs to register rules, and every rule receives a *path*
 * (`p.username`), not a value. The rules are reactive: the functions you pass to them (`when`,
 * `validate`, `message`...) re-run automatically when the signals they read change.
 */
export const registrationSchema = schema<RegistrationModel>((p) => {
  // --- Username: built-in rules, then an HTTP check that only runs once these pass -------------
  required(p.username, { message: 'Choose a username.' });
  minLength(p.username, 3, { message: 'Username must be at least 3 characters.' });
  maxLength(p.username, 20, { message: 'Username must be 20 characters or fewer.' });
  // pattern() calls regex.test(value): anchor it with ^...$ to match the whole value.
  pattern(p.username, /^[a-z0-9-]+$/, {
    message: 'Username can only use lowercase letters (a–z), digits and dashes.',
  });
  validateHttp(p.username, {
    // Builds an httpResource behind the scenes; returning a URL means "GET this".
    request: ({ value }) => usernameUrl(value()),
    // Wait for a pause in typing. The field reports pending() during the wait and the request.
    debounce: USERNAME_CHECK_DEBOUNCE_MS,
    onSuccess: (result: UsernameAvailability) =>
      result.available
        ? undefined
        : { kind: USERNAME_TAKEN, message: `“${result.username}” is already taken. Try another username.` },
    onError: (error) => ({
      kind: USERNAME_CHECK_FAILED,
      message: `Could not check whether this username is available (${readApiFailure(error).message})`,
    }),
  });

  // --- Email ---------------------------------------------------------------------------------
  required(p.email, { message: 'Enter your email address.' });
  email(p.email, { message: 'Enter an email address like name@example.com.' });

  // --- Passwords: a cross-field rule reads another field with valueOf() -------------------------
  required(p.password, { message: 'Choose a password.' });
  minLength(p.password, 8, { message: 'Password must be at least 8 characters.' });
  pattern(p.password, /\d/, { message: 'Password must include at least one digit.' });
  required(p.confirmPassword, { message: 'Type your password again to confirm it.' });
  validate(p.confirmPassword, ({ value, valueOf }) =>
    value() !== '' && value() !== valueOf(p.password)
      ? { kind: 'passwordMismatch', message: 'The two passwords do not match.' }
      : undefined,
  );

  // --- Age, plus a rule group that only applies to paid plans --------------------------------------
  required(p.age, { message: 'Enter your age.' });
  min(p.age, 13, { message: 'You must be at least 13 to register.' });
  max(p.age, 120, { message: 'Enter an age of 120 or less.' });
  applyWhen(
    p.age,
    ({ valueOf }) => valueOf(p.plan) !== 'free',
    // Inside a sub-schema, use the path it receives (`age`), never the outer `p`.
    (age) => min(age, 18, { message: 'Paid plans need an account holder aged 18 or over.' }),
  );

  // --- Team size: hidden unless the plan is "team". Hidden fields skip their validation rules. ----
  hidden(p.teamSize, { when: ({ valueOf }) => valueOf(p.plan) !== 'team' });
  required(p.teamSize, { message: 'Enter how many people are on your team.' });
  min(p.teamSize, 2, { message: 'A team has at least 2 people.' });
  max(p.teamSize, 50, { message: 'Team plans cover up to 50 people.' });

  // --- Skills: rules for every array item, plus one rule over the whole list ---------------------
  applyEach(p.skills, (skill) => {
    required(skill, { message: ({ index }) => `Skill ${index() + 1} is empty. Fill it in or remove it.` });
    maxLength(skill, 30, { message: ({ index }) => `Skill ${index() + 1} must be 30 characters or fewer.` });
  });
  validateTree(p.skills, ({ value, fieldTree }) => {
    // A tree validator can target a child field: the error lands on the duplicated item.
    const seen = new Set<string>();
    const errors: ValidationError.WithOptionalFieldTree[] = [];
    value().forEach((skill, index) => {
      const key = skill.trim().toLowerCase();
      if (key !== '' && seen.has(key)) {
        errors.push({
          kind: 'duplicateSkill',
          message: `Skill ${index + 1} repeats “${skill.trim()}”.`,
          fieldTree: fieldTree[index],
        });
      }
      seen.add(key);
    });
    return errors;
  });

  // --- Newsletter: disabled (with a reason) until the email is valid -----------------------------
  disabled(p.newsletter, {
    when: ({ stateOf }) => (stateOf(p.email).valid() ? false : 'Enter a valid email address first.'),
  });
});

/** The JSON body sent to POST /api/registrations. */
export interface RegistrationRequest {
  readonly username: string;
  readonly email: string;
  readonly password: string;
  readonly age: number | null;
  readonly plan: Plan;
  readonly teamSize: number | null;
  readonly skills: readonly string[];
  readonly newsletter: boolean;
}

/**
 * Hidden and disabled fields keep their value in the model (Signal Forms never deletes data), so the
 * submit action decides what to send. Compare Reactive Forms, where `form.value` silently leaves
 * out disabled controls and `getRawValue()` includes them.
 */
export function toRegistrationRequest(model: RegistrationModel): RegistrationRequest {
  return {
    username: model.username,
    email: model.email,
    password: model.password,
    age: model.age,
    plan: model.plan,
    teamSize: model.plan === 'team' ? model.teamSize : null,
    skills: model.skills.map((skill) => skill.trim()),
    newsletter: model.newsletter,
  };
}

/**
 * Maps a failed POST to errors Signal Forms can attach to fields. A returned error with a
 * `fieldTree` shows up in that field's `errors()` and clears itself as soon as the user edits the
 * field. Returns `undefined` when no field is to blame (outage, network error).
 */
export function registrationErrorsFor(
  error: unknown,
  registration: FieldTree<RegistrationModel>,
): ValidationError.WithOptionalFieldTree | undefined {
  const failure = readApiFailure(error);
  if (failure.field === 'username' && (failure.status === 409 || failure.status === 422)) {
    return { kind: 'server', message: failure.message, fieldTree: registration.username };
  }
  return undefined;
}
