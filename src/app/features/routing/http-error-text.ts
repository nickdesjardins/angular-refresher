import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../../core/http/api-models';

/** HTTP status of a failed request, or `null` when the error did not come from HttpClient. */
export function httpStatusOf(error: unknown): number | null {
  return error instanceof HttpErrorResponse ? error.status : null;
}

/**
 * A short, user-facing description of a failed request, e.g.
 * `503: Simulated outage: the fake backend's failure mode is on.`
 *
 * The fake API puts an `ApiError` (`{ message }`) in the response body. `HttpErrorResponse.error`
 * is typed `any`, so it is narrowed from `unknown` before use.
 */
export function httpErrorText(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body: unknown = error.error;
    return isApiError(body) ? `${error.status}: ${body.message}` : `${error.status}: ${error.message}`;
  }
  return error instanceof Error ? error.message : 'Unknown error';
}

function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null && 'message' in value && typeof value.message === 'string';
}
