import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup } from '@angular/forms';
import { USERNAME_CHECK_DEBOUNCE_MS, usernameUrl } from '../shared/registration-api';
import {
  errorMessages,
  passwordsMatchValidator,
  usernameAvailableValidator,
  usernameFormatValidator,
} from './reactive-validators';

function passwordsGroup(password: string, confirm: string) {
  return new FormGroup(
    { password: new FormControl(password, { nonNullable: true }), confirm: new FormControl(confirm, { nonNullable: true }) },
    { validators: passwordsMatchValidator },
  );
}

describe('reactive validators', () => {
  it('usernameFormatValidator rejects capitals and spaces but leaves empty values to required', () => {
    expect(usernameFormatValidator(new FormControl('Ada Lovelace'))).toEqual({
      usernameFormat: 'Username can only use lowercase letters (a–z), digits and dashes.',
    });
    expect(usernameFormatValidator(new FormControl('ada-1815'))).toBeNull();
    expect(usernameFormatValidator(new FormControl(''))).toBeNull();
  });

  it('passwordsMatchValidator puts the mismatch on the group and re-runs when either field changes', () => {
    const group = passwordsGroup('engine1843', 'engine1844');
    expect(group.errors).toEqual({ passwordsMismatch: 'The two passwords do not match.' });
    expect(group.controls.confirm.errors).toBeNull(); // the field itself is fine

    group.controls.password.setValue('engine1844');
    expect(group.errors).toBeNull();

    expect(passwordsGroup('engine1843', '').errors).toBeNull(); // nothing to compare yet
  });

  it('errorMessages() maps built-in errors to text and passes custom messages through', () => {
    const messages = errorMessages(
      { required: true, minlength: { requiredLength: 3, actualLength: 1 }, usernameFormat: 'Lowercase only.', odd: 42 },
      { required: 'Choose a username.', minlength: 'At least 3 characters.' },
    );

    expect(messages).toEqual([
      'Choose a username.',
      'At least 3 characters.',
      'Lowercase only.',
      'This value is not valid (odd).',
    ]);
    expect(errorMessages(null, {})).toEqual([]);
  });

  describe('usernameAvailableValidator', () => {
    let httpTesting: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
      httpTesting = TestBed.inject(HttpTestingController);
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
      httpTesting.verify();
    });

    function usernameControl(): FormControl<string> {
      // The factory calls inject(HttpClient), so it needs an injection context.
      const validator = TestBed.runInInjectionContext(() => usernameAvailableValidator());
      return new FormControl('', { nonNullable: true, asyncValidators: [validator] });
    }

    it('is PENDING during the debounce, sends one request for the last value, then reports a taken name', async () => {
      const control = usernameControl();

      control.setValue('adm');
      await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS / 2);
      control.setValue('admin'); // the previous run is unsubscribed, so its timer never fires
      expect(control.status).toBe('PENDING');

      await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
      httpTesting.expectNone(usernameUrl('adm'));
      httpTesting.expectOne(usernameUrl('admin')).flush({ username: 'admin', available: false });

      expect(control.status).toBe('INVALID');
      expect(control.errors).toEqual({ usernameTaken: '“admin” is already taken. Try another username.' });
    });

    it('turns a failed request into a usernameCheckFailed error', async () => {
      const control = usernameControl();

      control.setValue('ada');
      await vi.advanceTimersByTimeAsync(USERNAME_CHECK_DEBOUNCE_MS);
      httpTesting
        .expectOne(usernameUrl('ada'))
        .flush({ message: 'Down for maintenance.' }, { status: 503, statusText: 'Service Unavailable' });

      expect(control.getError('usernameCheckFailed')).toBe(
        'Could not check whether this username is available (Down for maintenance.)',
      );
    });
  });
});
