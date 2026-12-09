import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { catchError, map, of, switchMap, timer } from 'rxjs';
import { UsernameAvailability } from '../../../core/http/api-models';
import { readApiFailure, USERNAME_CHECK_DEBOUNCE_MS, usernameUrl } from '../shared/registration-api';

/*
 * Reactive Forms validators are plain functions: control in, `ValidationErrors | null` out.
 * Each error is a key plus a value; here the value is the message to display, so templates do not
 * need a lookup table for custom errors. (Built-in validators put details there instead, such as
 * `{ minlength: { requiredLength: 3, actualLength: 1 } }`.)
 */

/** A custom synchronous validator. Empty values are left to `Validators.required`. */
export const usernameFormatValidator: ValidatorFn = (control) => {
  const value: unknown = control.value;
  return typeof value === 'string' && value !== '' && !/^[a-z0-9-]+$/.test(value)
    ? { usernameFormat: 'Username can only use lowercase letters (a–z), digits and dashes.' }
    : null;
};

/**
 * A cross-field validator. It sits on the group that contains both fields, so it re-runs when
 * either of them changes, and its error lands on the group (not on `confirm`).
 */
export const passwordsMatchValidator: ValidatorFn = (group) => {
  const password: unknown = group.get('password')?.value;
  const confirm: unknown = group.get('confirm')?.value;
  return confirm !== '' && password !== confirm ? { passwordsMismatch: 'The two passwords do not match.' } : null;
};

/**
 * An async validator factory. Call it in an injection context (a field initializer) so it can
 * inject HttpClient. Angular runs async validators only after the sync ones pass, and unsubscribes
 * from the previous run on every new value: the `timer()` therefore acts as a debounce.
 */
export function usernameAvailableValidator(debounceMs = USERNAME_CHECK_DEBOUNCE_MS): AsyncValidatorFn {
  const http = inject(HttpClient);
  return (control: AbstractControl) => {
    const value: unknown = control.value;
    if (typeof value !== 'string' || value === '') {
      return of(null);
    }
    return timer(debounceMs).pipe(
      switchMap(() => http.get<UsernameAvailability>(usernameUrl(value))),
      map((result): ValidationErrors | null =>
        result.available ? null : { usernameTaken: `“${result.username}” is already taken. Try another username.` },
      ),
      catchError((error: unknown) =>
        of({
          usernameCheckFailed: `Could not check whether this username is available (${readApiFailure(error).message})`,
        }),
      ),
    );
  };
}

/** Messages for error keys whose value is not already a message (the built-in validators). */
export type ErrorMessages = Readonly<Partial<Record<string, string>>>;

/** Turns a control's `errors` object into display text, in insertion order. */
export function errorMessages(errors: ValidationErrors | null, messages: ErrorMessages): string[] {
  if (!errors) {
    return [];
  }
  return Object.entries(errors).map(([kind, detail]: [string, unknown]) => {
    const message = messages[kind];
    if (message !== undefined) {
      return message;
    }
    return typeof detail === 'string' ? detail : `This value is not valid (${kind}).`;
  });
}
