import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { REGISTRATIONS_URL, USERNAME_CHECK_DEBOUNCE_MS, usernameUrl } from '../shared/registration-api';
import { SignalRegistrationForm } from './signal-registration-form';

type Fixture = ComponentFixture<SignalRegistrationForm>;

function field(fixture: Fixture, name: string): HTMLInputElement {
  // [formField] names each input after its path, prefixed with the form's name option.
  const element = fixture.nativeElement.querySelector(`[name="registration.${name}"]`);
  if (!(element instanceof HTMLInputElement)) {
    throw new Error(`No input named registration.${name}`);
  }
  return element;
}

function typeInto(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
}

/** What a screen reader reads as the input's description. */
function description(input: HTMLInputElement): string {
  return (input.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .map((id) => document.getElementById(id)?.textContent?.trim() ?? '')
    .join(' ');
}

function button(fixture: Fixture, label: string): HTMLButtonElement {
  const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  const match = buttons.find((candidate) => candidate.textContent?.trim().startsWith(label));
  if (!match) {
    throw new Error(`No button labelled "${label}"`);
  }
  return match;
}

function submitStatus(fixture: Fixture): string {
  // The last role="status" region is the submission feedback under the buttons.
  const regions: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('form [role="status"]'));
  return regions.at(-1)?.textContent?.trim() ?? '';
}

describe('SignalRegistrationForm', () => {
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    httpTesting.verify();
  });

  it('shows a field error, and sets aria-invalid, only after the field is touched', async () => {
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    await fixture.whenStable();
    const email = field(fixture, 'email');

    typeInto(email, 'not-an-email');
    await fixture.whenStable();
    expect(email.getAttribute('aria-invalid')).toBeNull();
    expect(description(email)).not.toContain('Enter an email address like name@example.com.');

    email.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(description(email)).toContain('Enter an email address like name@example.com.');
  });

  it('announces the pending username check, then the server’s answer', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    TestBed.tick();
    const username = field(fixture, 'username');

    typeInto(username, 'ada');
    TestBed.tick();
    expect(description(username)).toContain('Checking availability…');
    httpTesting.expectNone(usernameUrl('ada')); // still inside the debounce window

    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    TestBed.tick();
    httpTesting.expectOne(usernameUrl('ada')).flush({ username: 'ada', available: true });

    await vi.waitFor(() => {
      TestBed.tick();
      expect(description(username)).toContain('“ada” is available.');
    });
  });

  it('blocks an invalid submit: shows every error, a summary, and focuses the first invalid field', async () => {
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    await fixture.whenStable();

    button(fixture, 'Create account').click();
    await fixture.whenStable();

    const username = field(fixture, 'username');
    expect(username.getAttribute('aria-invalid')).toBe('true');
    expect(field(fixture, 'email').getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('app-error-summary h4')?.textContent).toContain('problems');
    expect(submitStatus(fixture)).toContain('Not submitted.');
    expect(document.activeElement).toBe(username);
    httpTesting.expectNone(REGISTRATIONS_URL);
  });

  it('moves focus to the field when an error summary entry is activated', async () => {
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    await fixture.whenStable();
    button(fixture, 'Create account').click();
    await fixture.whenStable();

    button(fixture, 'Enter your email address.').click();

    expect(document.activeElement).toBe(field(fixture, 'email'));
  });

  it('posts a valid registration and announces the created account', async () => {
    vi.useFakeTimers(); // keeps the debounced username check from firing during the test
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    TestBed.tick();

    button(fixture, 'Fill with example data').click();
    TestBed.tick();
    button(fixture, 'Create account').click();
    TestBed.tick();
    expect(submitStatus(fixture)).toBe('Creating your account…');

    const request = httpTesting.expectOne({ method: 'POST', url: REGISTRATIONS_URL });
    expect(request.request.body).toMatchObject({ username: 'ada-lovelace', plan: 'team', teamSize: 4 });
    expect(request.request.body).not.toHaveProperty('confirmPassword');
    request.flush({ id: 'reg-1', username: 'ada-lovelace' }, { status: 201, statusText: 'Created' });

    await vi.waitFor(() => {
      TestBed.tick();
      expect(submitStatus(fixture)).toBe('Account created for “ada-lovelace” (id reg-1).');
    });
  });

  it('keeps Reset and Fill inert while the registration is being posted', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    TestBed.tick();
    button(fixture, 'Fill with example data').click();
    TestBed.tick();
    button(fixture, 'Create account').click();
    TestBed.tick();

    const reset = button(fixture, 'Reset');
    expect(reset.getAttribute('aria-disabled')).toBe('true');
    reset.click();
    TestBed.tick();
    expect(field(fixture, 'email').value).toBe('ada@example.com'); // the sent data is still on screen

    // Edit a field first: an unguarded Fill would put the example email back.
    const fill = button(fixture, 'Fill with example data');
    expect(fill.getAttribute('aria-disabled')).toBe('true');
    typeInto(field(fixture, 'email'), 'grace@example.com');
    TestBed.tick();
    fill.click();
    TestBed.tick();
    expect(field(fixture, 'email').value).toBe('grace@example.com');

    httpTesting
      .expectOne({ method: 'POST', url: REGISTRATIONS_URL })
      .flush({ id: 'reg-3', username: 'ada-lovelace' }, { status: 201, statusText: 'Created' });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(submitStatus(fixture)).toBe('Account created for “ada-lovelace” (id reg-3).');
    });
    expect(button(fixture, 'Reset').getAttribute('aria-disabled')).toBeNull();
    expect(button(fixture, 'Fill with example data').getAttribute('aria-disabled')).toBeNull();
  });

  it('reports an outage in the status message without blocking a retry', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    TestBed.tick();
    button(fixture, 'Fill with example data').click();
    TestBed.tick();

    button(fixture, 'Create account').click();
    TestBed.tick();
    httpTesting
      .expectOne({ method: 'POST', url: REGISTRATIONS_URL })
      .flush({ message: 'The service is down for maintenance.' }, { status: 503, statusText: 'Service Unavailable' });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(submitStatus(fixture)).toBe(
        'Not created. The service is down for maintenance. Your answers are kept, so you can try again.',
      );
    });

    // Nothing was attached to the form, so the same data can be submitted again straight away.
    button(fixture, 'Create account').click();
    TestBed.tick();
    httpTesting
      .expectOne({ method: 'POST', url: REGISTRATIONS_URL })
      .flush({ id: 'reg-2', username: 'ada-lovelace' }, { status: 201, statusText: 'Created' });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(submitStatus(fixture)).toBe('Account created for “ada-lovelace” (id reg-2).');
    });
  });

  it('resets values, touched state and errors, and says so', async () => {
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    await fixture.whenStable();
    const email = field(fixture, 'email');
    typeInto(email, 'not-an-email');
    button(fixture, 'Create account').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('[aria-invalid="true"]').length).toBeGreaterThan(0);

    button(fixture, 'Reset').click();
    await fixture.whenStable();

    expect(email.value).toBe('');
    expect(fixture.nativeElement.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('app-error-summary')).toBeNull();
    expect(submitStatus(fixture)).toBe('The form was reset.');
  });

  it('focuses a new skill input, and a neighbouring one after a removal', async () => {
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    await fixture.whenStable();

    button(fixture, '+ Add a skill').click();
    await fixture.whenStable();
    button(fixture, '+ Add a skill').click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(field(fixture, 'skills.1'));

    typeInto(field(fixture, 'skills.0'), 'signals');
    typeInto(field(fixture, 'skills.1'), 'rxjs');
    button(fixture, 'Remove skill 1').click();
    await fixture.whenStable();

    expect(field(fixture, 'skills.0').value).toBe('rxjs');
    expect(fixture.nativeElement.querySelector('[name="registration.skills.1"]')).toBeNull();
    expect(document.activeElement).toBe(field(fixture, 'skills.0'));
  });

  it('keeps focus on the username when the failed check is retried', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    TestBed.tick();
    const username = field(fixture, 'username');
    typeInto(username, 'ada');
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    TestBed.tick();
    httpTesting
      .expectOne(usernameUrl('ada'))
      .flush({ message: 'Down for maintenance.' }, { status: 503, statusText: 'Service Unavailable' });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(description(username)).toContain('Could not check whether this username is available');
    });

    const retry = button(fixture, 'Check availability again');
    retry.focus();
    retry.click();
    TestBed.tick();

    expect(document.activeElement).toBe(username);
    expect(description(username)).toContain('Checking availability…');
    await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
    TestBed.tick();
    httpTesting.expectOne(usernameUrl('ada')).flush({ username: 'ada', available: true });
    await vi.waitFor(() => {
      TestBed.tick();
      expect(description(username)).toContain('“ada” is available.');
    });
  });

  it('maps a 409 from the server onto the username field and moves focus there', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(SignalRegistrationForm);
    TestBed.tick();
    button(fixture, 'Fill with example data').click();
    TestBed.tick();
    const username = field(fixture, 'username');
    typeInto(username, 'ada-race');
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
    expect(submitStatus(fixture)).toContain('Choose another username');
    expect(document.activeElement).toBe(username);
  });
});
