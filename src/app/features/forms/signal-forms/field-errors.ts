import { Component, computed, input } from '@angular/core';
import { ReadonlyFieldTree, ValidationError } from '@angular/forms/signals';
import { ErrorList } from '../shared/error-list';

/** Message for an error; some built-in errors (a number input's `parse` error) carry none. */
export function errorText(error: ValidationError): string {
  if (error.message) {
    return error.message;
  }
  return error.kind === 'parse' ? 'Enter a number.' : `This value is not valid (${error.kind}).`;
}

/**
 * Lists a Signal Forms field's errors once the field is touched: on blur, or for every field at
 * once when the form is submitted. Waiting for that avoids shouting "required!" while someone types.
 */
@Component({
  selector: 'app-field-errors',
  imports: [ErrorList],
  template: `<app-error-list [messages]="messages()" [errorId]="errorId()" />`,
})
export class FieldErrors {
  /** Any field of any form: a FieldTree<T> is assignable to ReadonlyFieldTree<unknown>. */
  readonly field = input.required<ReadonlyFieldTree<unknown>>();
  readonly errorId = input.required<string>();
  /** Error kinds already announced somewhere else (the username's live availability line). */
  readonly exclude = input<readonly string[]>([]);

  protected readonly messages = computed(() => {
    const state = this.field()();
    if (!state.touched()) {
      return [];
    }
    const excluded = this.exclude();
    return state
      .errors()
      .filter((error) => !excluded.includes(error.kind))
      .map(errorText);
  });
}
