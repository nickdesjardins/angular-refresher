import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { EMPTY_SIGNUP, SignupModel, signupSchema } from './signup-form';

describe('signupSchema (Signal Forms)', () => {
  // form() takes its injector from the current injection context (or from its options).
  // Inside a component that is automatic; in a plain test, borrow TestBed's injector.
  function createSignupForm(initial: SignupModel = EMPTY_SIGNUP) {
    return TestBed.runInInjectionContext(() => form(signal(initial), signupSchema));
  }

  it('reports empty fields as required', () => {
    const signup = createSignupForm();

    expect(signup.email().errors().map((error) => error.kind)).toEqual(['required']);
    expect(signup.password().errors().map((error) => error.kind)).toEqual(['required']);
    expect(signup().valid()).toBe(false);
  });

  it('checks the email format and the password length', () => {
    const signup = createSignupForm();

    signup.email().value.set('ada@');
    signup.password().value.set('short');

    expect(signup.email().getError('email')?.message).toBe('Enter a valid email address.');
    expect(signup.password().getError('minLength')?.message).toBe('Use at least 8 characters.');
  });

  it('is valid once every rule passes, and writes through to the model', () => {
    const model = signal(EMPTY_SIGNUP);
    const signup = TestBed.runInInjectionContext(() => form(model, signupSchema));

    signup.email().value.set('ada@example.com');
    signup.password().value.set('analytical-engine');

    expect(signup().valid()).toBe(true);
    expect(model()).toEqual({ email: 'ada@example.com', password: 'analytical-engine' });
  });
});
