import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FieldTree, form, submit } from '@angular/forms/signals';
import { USERNAME_CHECK_DEBOUNCE_MS, usernameUrl } from '../shared/registration-api';
import {
  createEmptyRegistration,
  createExampleRegistration,
  registrationErrorsFor,
  RegistrationModel,
  registrationSchema,
  toRegistrationRequest,
  USERNAME_CHECK_FAILED,
  USERNAME_TAKEN,
} from './registration-schema';

/**
 * Schema tests need no component: form() only needs an injection context (for the httpResource
 * behind validateHttp), which TestBed.runInInjectionContext() provides.
 */
function createForm(initial: RegistrationModel = createEmptyRegistration()) {
  const model = signal(initial);
  const registration = TestBed.runInInjectionContext(() => form(model, registrationSchema));
  return { model, registration };
}

function kinds(field: FieldTree<unknown>): string[] {
  return field()
    .errors()
    .map((error) => error.kind);
}

describe('registrationSchema', () => {
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      // validateHttp() goes through HttpClient; the testing backend answers instead of a server.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    httpTesting.verify();
  });

  it('reports built-in rule errors with the custom messages', () => {
    const { registration } = createForm();

    expect(kinds(registration.username)).toEqual(['required']);
    expect(registration.username().errors()[0].message).toBe('Choose a username.');

    registration.username().value.set('Ab');
    expect(kinds(registration.username).sort()).toEqual(['minLength', 'pattern']);

    registration.email().value.set('not-an-email');
    expect(registration.email().getError('email')?.message).toBe('Enter an email address like name@example.com.');

    registration.age().value.set(12);
    expect(registration.age().getError('min')?.message).toBe('You must be at least 13 to register.');
    expect(registration().valid()).toBe(false);
  });

  it('exposes rule metadata such as required() as signals', () => {
    const { registration } = createForm();

    expect(registration.username().required()).toBe(true);
    expect(registration.newsletter().required()).toBe(false);
  });

  it('validates the password confirmation against the password, in both directions', () => {
    const { registration } = createForm();

    registration.password().value.set('secret123');
    registration.confirmPassword().value.set('secret124');
    expect(registration.confirmPassword().getError('passwordMismatch')?.message).toBe(
      'The two passwords do not match.',
    );

    registration.confirmPassword().value.set('secret123');
    expect(registration.confirmPassword().errors()).toEqual([]);

    // The rule reads the password with valueOf(), so changing the *other* field re-validates.
    registration.password().value.set('changed123');
    expect(kinds(registration.confirmPassword)).toEqual(['passwordMismatch']);
  });

  it('hides the team size (skipping its rules) unless the plan is "team"', () => {
    const { registration } = createForm();

    expect(registration.teamSize().hidden()).toBe(true);
    expect(registration.teamSize().errors()).toEqual([]);

    registration.plan().value.set('team');
    expect(registration.teamSize().hidden()).toBe(false);
    expect(kinds(registration.teamSize)).toEqual(['required']);

    registration.teamSize().value.set(1);
    expect(registration.teamSize().getError('min')?.message).toBe('A team has at least 2 people.');
  });

  it('applies the 18+ rule group only while a paid plan is selected (applyWhen)', () => {
    const { registration } = createForm();
    registration.age().value.set(16);
    expect(registration.age().errors()).toEqual([]);

    registration.plan().value.set('pro');
    expect(registration.age().getError('min')?.message).toBe(
      'Paid plans need an account holder aged 18 or over.',
    );

    registration.plan().value.set('free');
    expect(registration.age().errors()).toEqual([]);
  });

  it('disables the newsletter with a reason until the email is valid', () => {
    const { registration } = createForm();

    expect(registration.newsletter().disabled()).toBe(true);
    expect(registration.newsletter().disabledReasons().map((reason) => reason.message)).toEqual([
      'Enter a valid email address first.',
    ]);

    registration.email().value.set('ada@example.com');
    expect(registration.newsletter().disabled()).toBe(false);
  });

  it('validates every skill (applyEach) and flags duplicates on the repeated item (validateTree)', () => {
    const { model, registration } = createForm();

    model.update((value) => ({ ...value, skills: ['Signals', '', 'signals '] }));

    expect(registration.skills[1]().errors()[0].message).toBe('Skill 2 is empty. Fill it in or remove it.');
    expect(registration.skills[2]().getError('duplicateSkill')?.message).toBe('Skill 3 repeats “signals”.');
    expect(registration.skills[0]().errors()).toEqual([]);
    expect(registration.skills().errorSummary()).toHaveLength(2);
  });

  it('checks username availability over HTTP after a debounce: pending, then taken', async () => {
    vi.useFakeTimers();
    const { registration } = createForm();
    // Read the async state once, as the template's first render does. The debounce starts from
    // whatever value it first sees, so this makes the later change go through the debounce.
    expect(registration.username().pending()).toBe(false);

    registration.username().value.set('admin');
    TestBed.tick(); // runs effects: the debounce timer starts

    // valid() is false while a validator is pending, but invalid() only counts real errors.
    expect(registration.username().pending()).toBe(true);
    expect(registration.username().valid()).toBe(false);
    expect(registration.username().invalid()).toBe(false);
    httpTesting.expectNone(usernameUrl('admin'));

    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    TestBed.tick(); // the httpResource sends its request
    httpTesting.expectOne(usernameUrl('admin')).flush({ username: 'admin', available: false });

    await vi.waitFor(() => expect(registration.username().pending()).toBe(false));
    expect(registration.username().getError(USERNAME_TAKEN)?.message).toBe(
      '“admin” is already taken. Try another username.',
    );
  });

  it('does not call the server while the synchronous rules fail', async () => {
    vi.useFakeTimers();
    const { registration } = createForm();

    registration.username().value.set('a'); // too short: async validation never starts
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS * 2);
    TestBed.tick();

    httpTesting.expectNone(() => true);
    expect(registration.username().pending()).toBe(false);
  });

  it('marks the username valid when the server says it is available, and reports failed checks', async () => {
    vi.useFakeTimers();
    const { registration } = createForm();
    expect(registration.username().valid()).toBe(false);

    registration.username().value.set('ada');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    TestBed.tick();
    httpTesting.expectOne(usernameUrl('ada')).flush({ username: 'ada', available: true });
    await vi.waitFor(() => expect(registration.username().valid()).toBe(true));

    registration.username().value.set('ada2');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    TestBed.tick();
    httpTesting
      .expectOne(usernameUrl('ada2'))
      .flush({ message: 'Down for maintenance.' }, { status: 503, statusText: 'Service Unavailable' });
    await vi.waitFor(() => expect(registration.username().getError(USERNAME_CHECK_FAILED)).toBeDefined());
  });

  it('submits through submit(), and routes a 409 to the username field until it is edited', async () => {
    const { registration } = createForm(createExampleRegistration());
    const conflict = new HttpErrorResponse({
      status: 409,
      error: { message: 'Sorry, "ada-lovelace" was registered a moment ago.', field: 'username' },
    });

    const succeeded = await submit(registration, async (field) => registrationErrorsFor(conflict, field));

    expect(succeeded).toBe(false);
    expect(registration.username().getError('server')?.message).toBe(
      'Sorry, "ada-lovelace" was registered a moment ago.',
    );
    // submit() marks every interactive field as touched so their errors become visible.
    expect(registration.email().touched()).toBe(true);

    // Submission errors are one-shot: editing the field clears them.
    registration.username().value.set('ada-two');
    expect(registration.username().getError('server')).toBeUndefined();
  });

  it('resolves submit() to true when the action returns no errors', async () => {
    const { registration } = createForm(createExampleRegistration());
    const action = vi.fn(async () => undefined);

    expect(await submit(registration, action)).toBe(true);
    expect(action).toHaveBeenCalledTimes(1);
    expect(registration().submitting()).toBe(false);
  });

  it('blocks the next submit while a root-level submission error is present (why outages are not returned as errors)', async () => {
    const { registration } = createForm(createExampleRegistration());
    await submit(registration, async () => ({ kind: 'server', message: 'Service unavailable.' }));
    expect(registration().invalid()).toBe(true);

    const retry = vi.fn(async () => undefined);
    expect(await submit(registration, retry)).toBe(false);
    expect(retry).not.toHaveBeenCalled();
  });

  it('builds the request body from the model, dropping the confirmation and hidden team size', () => {
    const request = toRegistrationRequest({ ...createExampleRegistration(), plan: 'pro', skills: [' rxjs '] });

    expect(request).not.toHaveProperty('confirmPassword');
    expect(request.teamSize).toBeNull();
    expect(request.skills).toEqual(['rxjs']);
  });
});
