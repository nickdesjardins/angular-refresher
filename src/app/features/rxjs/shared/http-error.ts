import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../../../core/http/api-models';

/**
 * Turns whatever an HTTP call failed with into one short sentence for the UI.
 *
 * Every API in this lab surfaces the same `HttpErrorResponse`: HttpClient errors directly,
 * `httpResource().error()`, and `resource()` / `rxResource()` errors (Angular keeps an error-like
 * value as it is). The fake API puts `{ message }` in the response body (`ApiError`).
 * `statusText` is deprecated (it is unreliable over HTTP/2+), so only the numeric status is shown.
 */
export function describeHttpError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    const detail = isApiError(body) ? body.message : 'The server returned an error.';
    return error.status === 0 ? `Network error: ${detail}` : `HTTP ${error.status}: ${detail}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Something went wrong.';
}

function isApiError(value: unknown): value is ApiError {
  return (
    typeof value === 'object' && value !== null && 'message' in value && typeof value.message === 'string'
  );
}
