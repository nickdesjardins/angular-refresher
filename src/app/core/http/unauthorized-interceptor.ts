import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ActivityLog } from '../activity-log/activity-log';
import { AuthStore } from '../auth/auth-store';

/**
 * Centralised error handling: a 401 from the API means the session the request was sent with is no
 * longer valid, so sign the user out (guards will then send them to the login page on their next
 * navigation). A late 401 for an older session (the user signed in or out while the request was in
 * flight) leaves the current session alone.
 * The error is re-thrown so the calling code can still show its own error state.
 */
export const unauthorizedInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthStore);
  const log = inject(ActivityLog);
  // This body runs when the request is sent, right after authTokenInterceptor read the same token,
  // so this is the session the request belongs to (null: nobody was signed in).
  const sentWith = auth.token();

  return next(req).pipe(
    catchError((error: unknown) => {
      const forCurrentSession = sentWith !== null && auth.token() === sentWith;
      if (error instanceof HttpErrorResponse && error.status === 401 && forCurrentSession) {
        log.add('http', `401 from ${req.method} ${req.url}: clearing the session`, 'warn');
        auth.logout('Signed out automatically after a 401 response');
      }
      return throwError(() => error);
    }),
  );
};
