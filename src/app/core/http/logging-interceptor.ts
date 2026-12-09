import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize, tap } from 'rxjs';
import { ActivityLog } from '../activity-log/activity-log';
import { SKIP_ACTIVITY_LOG } from './http-context';

let requestCounter = 0;

/**
 * Logs every request's outcome and timing to the shared ActivityLog:
 *   →  #3 GET /api/features?sort=name
 *   ←  #3 200 in 604 ms
 *   ✕  #4 503 in 1210 ms
 *   ⨯  #5 cancelled after 150 ms           (e.g. switchMap() dropped it)
 *
 * Opt a request out with `new HttpContext().set(SKIP_ACTIVITY_LOG, true)`.
 */
export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_ACTIVITY_LOG)) {
    return next(req);
  }

  const log = inject(ActivityLog);
  requestCounter += 1;
  const id = `#${requestCounter}`;
  const started = performance.now();
  const elapsed = () => `${Math.round(performance.now() - started)} ms`;
  const auth = req.headers.has('Authorization') ? ' (with Authorization header)' : '';
  let settled = false;

  log.add('http', `→ ${id} ${req.method} ${req.urlWithParams}${auth}`);

  return next(req).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          settled = true;
          log.add('http', `← ${id} ${event.status} in ${elapsed()}`, 'success');
        }
      },
      error: (error: unknown) => {
        settled = true;
        // (statusText is deprecated: with HTTP/2+ it is unreliable, so only the code is logged.)
        const status = error instanceof HttpErrorResponse ? String(error.status) : 'error';
        log.add('http', `✕ ${id} ${status} in ${elapsed()}`, 'error');
      },
    }),
    // finalize() also runs on unsubscribe, which is how we detect cancellation.
    finalize(() => {
      if (!settled) {
        log.add('http', `⨯ ${id} cancelled after ${elapsed()}`, 'warn');
      }
    }),
  );
};
