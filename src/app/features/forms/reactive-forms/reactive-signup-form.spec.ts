import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { REGISTRATIONS_URL, USERNAME_CHECK_DEBOUNCE_MS, usernameUrl } from '../shared/registration-api';
import { ReactiveSignupForm } from './reactive-signup-form';

type Fixture = ComponentFixture<ReactiveSignupForm>;

function control(fixture: Fixture, name: string): HTMLInputElement {
  const element = fixture.nativeElement.querySelector(`input[formcontrolname="${name}"]`);
  if (!(element instanceof HTMLInputElement)) {
    throw new Error(`No input for formControlName "${name}"`);
  }
  return element;
}

function skillInputs(fixture: Fixture): HTMLInputElement[] {
  return Array.from(fixture.nativeElement.querySelectorAll('fieldset input'));
}

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

function description(input: HTMLInputElement): string {
  return (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
    .join(' ');
}

function submitStatus(fixture: Fixture): string {
  const regions: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('form [role="status"]'));
  return regions.at(-1)?.textContent?.trim() ?? '';
}

function button(fixture: Fixture, label: string): HTMLButtonElement {
  const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const match = buttons.find((candidate) => candidate.textContent?.trim().startsWith(label));
  if (!match) {
    throw new Error(`No button labelled "${label}"`);
  }
  return match;
}

describe('ReactiveSignupForm', () => {
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    httpTesting.verify();
  });

  it('adds and removes FormArray rows, moving focus to a sensible control', async () => {
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    await fixture.whenStable();

    button(fixture, '+ Add a skill').click();
    await fixture.whenStable();
    button(fixture, '+ Add a skill').click();
    await fixture.whenStable();
    expect(skillInputs(fixture)).toHaveLength(2);
    expect(document.activeElement).toBe(skillInputs(fixture)[1]);

    typeInto(skillInputs(fixture)[0], 'signals');
    typeInto(skillInputs(fixture)[1], 'rxjs');
    button(fixture, 'Remove skill 1').click();
    await fixture.whenStable();

    expect(skillInputs(fixture).map((input) => input.value)).toEqual(['rxjs']);
    expect(document.activeElement).toBe(skillInputs(fixture)[0]);
  });

  it('shows the errors of every field the user has left, not only the first one', async () => {
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    await fixture.whenStable();
    const email = control(fixture, 'email');
    const password = control(fixture, 'password');

    typeInto(email, 'nope');
    email.dispatchEvent(new Event('blur'));
    typeInto(password, 'short');
    password.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(description(email)).toContain('Enter an email address like name@example.com.');
    expect(password.getAttribute('aria-invalid')).toBe('true');
    expect(description(password)).toContain('Password must be at least 8 characters.');
  });

  it('shows the cross-field mismatch under the confirmation input', async () => {
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    await fixture.whenStable();
    const confirm = control(fixture, 'confirm');

    typeInto(control(fixture, 'password'), 'engine1843');
    typeInto(confirm, 'engine1844');
    confirm.dispatchEvent(new Event('blur'));
    await fixture.whenStable();

    expect(confirm.getAttribute('aria-invalid')).toBe('true');
    expect(description(confirm)).toContain('The two passwords do not match.');
  });

  it('renders the async username result although no DOM event follows it', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    TestBed.tick();
    const username = control(fixture, 'username');

    typeInto(username, 'admin');
    TestBed.tick();
    expect(description(username)).toContain('Checking availability…');

    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    httpTesting.expectOne(usernameUrl('admin')).flush({ username: 'admin', available: false });
    TestBed.tick();

    expect(description(username)).toContain('“admin” is already taken. Try another username.');
  });

  it('blocks an invalid submit, reveals every error and focuses the first invalid field', async () => {
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    await fixture.whenStable();

    button(fixture, 'Create account').click();
    await fixture.whenStable();

    expect(control(fixture, 'email').getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('app-error-summary h4')?.textContent).toContain('problems');
    expect(document.activeElement).toBe(control(fixture, 'username'));
    httpTesting.expectNone(REGISTRATIONS_URL);
  });

  it('moves focus to the field when an error summary entry is activated', async () => {
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    await fixture.whenStable();
    button(fixture, 'Create account').click();
    await fixture.whenStable();

    button(fixture, 'Enter your email address.').click();

    expect(document.activeElement).toBe(control(fixture, 'email'));
  });

  it('waits for a pending username check before posting', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    TestBed.tick();
    typeInto(control(fixture, 'email'), 'ada@example.com');
    typeInto(control(fixture, 'password'), 'engine1843');
    typeInto(control(fixture, 'confirm'), 'engine1843');
    typeInto(control(fixture, 'username'), 'ada-lovelace');
    TestBed.tick();

    button(fixture, 'Create account').click(); // the username check is still PENDING
    TestBed.tick();
    httpTesting.expectNone(REGISTRATIONS_URL);
    expect(submitStatus(fixture)).toBe('');

    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    httpTesting.expectOne(usernameUrl('ada-lovelace')).flush({ username: 'ada-lovelace', available: true });
    const post = await vi.waitFor(() => httpTesting.expectOne({ method: 'POST', url: REGISTRATIONS_URL }));
    expect(post.request.body).toEqual({
      username: 'ada-lovelace',
      email: 'ada@example.com',
      password: 'engine1843',
      skills: [],
    });
    post.flush({ id: 'reg-7', username: 'ada-lovelace' }, { status: 201, statusText: 'Created' });

    await vi.waitFor(() => {
      TestBed.tick();
      expect(submitStatus(fixture)).toBe('Account created for “ada-lovelace” (id reg-7).');
    });
  });

  it('drops a submit that was waiting for the username check when Reset is pressed', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    TestBed.tick();
    typeInto(control(fixture, 'username'), 'ada-lovelace');
    TestBed.tick();

    button(fixture, 'Create account').click(); // waits: the username check is PENDING
    TestBed.tick();
    button(fixture, 'Reset').click(); // its status change ends the wait
    await vi.advanceTimersByTimeAsync(0); // lets the waiting submit() resume
    TestBed.tick();

    // The reset form must stay clean: no errors revealed, no summary, no "Not submitted" message.
    expect(fixture.nativeElement.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('app-error-summary')).toBeNull();
    expect(submitStatus(fixture)).toBe('The form was reset.');
    httpTesting.expectNone(REGISTRATIONS_URL);
  });

  it('keeps Reset inert while the registration is being posted', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    TestBed.tick();
    typeInto(control(fixture, 'username'), 'ada-lovelace');
    typeInto(control(fixture, 'email'), 'ada@example.com');
    typeInto(control(fixture, 'password'), 'engine1843');
    typeInto(control(fixture, 'confirm'), 'engine1843');
    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    httpTesting.expectOne(usernameUrl('ada-lovelace')).flush({ username: 'ada-lovelace', available: true });
    TestBed.tick();

    button(fixture, 'Create account').click();
    TestBed.tick();
    const reset = button(fixture, 'Reset');
    expect(reset.getAttribute('aria-disabled')).toBe('true');
    reset.click();
    TestBed.tick();
    expect(control(fixture, 'email').value).toBe('ada@example.com');

    httpTesting
      .expectOne({ method: 'POST', url: REGISTRATIONS_URL })
      .flush({ id: 'reg-8', username: 'ada-lovelace' }, { status: 201, statusText: 'Created' });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(submitStatus(fixture)).toBe('Account created for “ada-lovelace” (id reg-8).');
    });
  });

  it('resets the FormArray, the values and the visible errors', async () => {
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    await fixture.whenStable();
    button(fixture, '+ Add a skill').click();
    await fixture.whenStable();
    typeInto(control(fixture, 'email'), 'nope');
    button(fixture, 'Create account').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('[aria-invalid="true"]').length).toBeGreaterThan(0);

    button(fixture, 'Reset').click();
    await fixture.whenStable();

    expect(skillInputs(fixture)).toHaveLength(0);
    expect(control(fixture, 'email').value).toBe('');
    expect(fixture.nativeElement.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('app-error-summary')).toBeNull();
    expect(submitStatus(fixture)).toBe('The form was reset.');
  });

  it('maps a 409 onto the username control with setErrors()', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ReactiveSignupForm);
    TestBed.tick();
    const username = control(fixture, 'username');
    typeInto(username, 'ada-race');
    typeInto(control(fixture, 'email'), 'ada@example.com');
    typeInto(control(fixture, 'password'), 'engine1843');
    typeInto(control(fixture, 'confirm'), 'engine1843');
    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    httpTesting.expectOne(usernameUrl('ada-race')).flush({ username: 'ada-race', available: true });
    TestBed.tick();

    button(fixture, 'Create account').click();
    TestBed.tick();
    const message = 'Sorry, "ada-race" was registered by someone else a moment ago.';
    httpTesting
      .expectOne({ method: 'POST', url: REGISTRATIONS_URL })
      .flush({ message, field: 'username' }, { status: 409, statusText: 'Conflict' });

    await vi.waitFor(() => {
      TestBed.tick();
      expect(username.getAttribute('aria-invalid')).toBe('true');
    });
    expect(description(username)).toContain(message);
    expect(document.activeElement).toBe(username);
  });
});
