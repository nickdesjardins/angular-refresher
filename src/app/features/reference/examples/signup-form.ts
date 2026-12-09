import { email, minLength, required, schema } from '@angular/forms/signals';

export interface SignupModel {
  email: string;
  password: string;
}

export const EMPTY_SIGNUP: SignupModel = { email: '', password: '' };

/**
 * Testing-guide example: Signal Forms validation rules, declared once as a reusable schema.
 * A component would call `form(signal(EMPTY_SIGNUP), signupSchema)` and bind the fields with
 * [formField]. Because the rules live outside any component, signup-form.spec.ts tests them
 * without rendering anything.
 */
export const signupSchema = schema<SignupModel>((path) => {
  required(path.email, { message: 'Enter your email address.' });
  email(path.email, { message: 'Enter a valid email address.' });
  required(path.password, { message: 'Choose a password.' });
  minLength(path.password, 8, { message: 'Use at least 8 characters.' });
});
