import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { retry, throwError, timer } from 'rxjs';
import { ActivityLog } from '../activity-log/activity-log';
import { MAX_RETRIES } from './http-context';

const RETRY_BASE_DELAY_MS = 300;

/**
 * Retries failed GET requests on transient errors (network status 0 or 5xx) with a growing delay.
 * Only GETs are retried: repeating a POST could create the same thing twice.
 *
 * The number of retries comes from the MAX_RETRIES HttpContextToken (default 1), so a request
 * can opt out: `{ context: new HttpContext().set(MAX_RETRIES, 0) }`.
 */
export const retryInterceptor: HttpInterceptorFn = (req, next) => {
  const maxRetries = req.context.get(MAX_RETRIES);
  if (req.method !== 'GET' || maxRetries <= 0) {
    return next(req);
  }

  const log = inject(ActivityLog);

  return next(req).pipe(
    retry({
      count: maxRetries,
      delay: (error: unknown, attempt: number) => {
        const transient =
          error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500);
        if (!transient) {
          return throwError(() => error); // 4xx: retrying will not help
        }
        log.add(
          'http',
          `↻ Retry ${attempt}/${maxRetries} for ${req.method} ${req.urlWithParams} after ${error.status}`,
          'warn',
        );
        return timer(RETRY_BASE_DELAY_MS * attempt);
      },
    }),
  );
};
