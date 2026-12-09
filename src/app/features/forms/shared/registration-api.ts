import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../../../core/http/api-models';

/**
 * Endpoints of the in-memory fake API used by both demo forms (see core/http/api-models.ts).
 * Every request goes through the app's interceptor chain, so it shows up in the activity log.
 */
export const REGISTRATIONS_URL = '/api/registrations';

/** How long the username availability check waits after the last keystroke. */
export const USERNAME_CHECK_DEBOUNCE_MS = 400;

/** `GET /api/usernames/:name` answers `{ username, available }`. */
export function usernameUrl(username: string): string {
  return `/api/usernames/${encodeURIComponent(username)}`;
}

/** What the UI needs to know about a failed request. */
export interface ApiFailure {
  /** HTTP status code, or 0 when the request never got a response. */
  readonly status: number;
  readonly message: string;
  /** The input the server blames, e.g. `username` for a 409 on POST /api/registrations. */
  readonly field?: string;
}

/**
 * Narrows the `unknown` thrown by `firstValueFrom(http.post(...))` into something displayable.
 * HttpClient rejects with an HttpErrorResponse whose `error` property holds the parsed body.
 */
export function readApiFailure(error: unknown): ApiFailure {
  if (!(error instanceof HttpErrorResponse)) {
    return { status: 0, message: 'Something unexpected went wrong.' };
  }
  const body: unknown = error.error;
  if (isApiError(body)) {
    return body.field
      ? { status: error.status, message: body.message, field: body.field }
      : { status: error.status, message: body.message };
  }
  return {
    status: error.status,
    message: error.status === 0 ? 'The server could not be reached.' : `The server answered ${error.status}.`,
  };
}

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string' &&
    (!('field' in value) || value.field === undefined || typeof value.field === 'string')
  );
}

/** Keys whose values the state panels never echo (password, confirmPassword, passwords.confirm...). */
export function isSecretKey(key: string): boolean {
  return /password|confirm/i.test(key);
}

/** Shows a secret as one bullet per character, so its length (and emptiness) is still visible. */
export function maskSecret(value: string): string {
  return '•'.repeat(value.length);
}

/** Replaces password values so the "model as JSON" panels never echo what was typed. */
export function maskSecrets(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(maskSecrets);
  }
  if (typeof value !== 'object' || value === null) {
    return value;
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]: [string, unknown]) => [
      key,
      isSecretKey(key) && typeof entry === 'string' ? maskSecret(entry) : maskSecrets(entry),
    ]),
  );
}
