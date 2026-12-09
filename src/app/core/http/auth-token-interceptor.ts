import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthStore } from '../auth/auth-store';
import { parseAppApiUrl } from './app-api-url';

/**
 * Adds `Authorization: Bearer <token>` to this app's own API requests (relative `/api/...` URLs)
 * while a demo user is signed in. Requests to other origins never get the token.
 *
 * THEN (older Angular): a class implementing HttpInterceptor with
 *   intercept(req: HttpRequest<any>, next: HttpHandler) { ... next.handle(req) }
 * registered as { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }.
 *
 * NOW: a plain function. It can call inject() because Angular runs interceptors in an injection
 * context, and it is registered with provideHttpClient(withInterceptors([...])) in app.config.ts.
 */
export const authTokenInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthStore).token();

  if (!token || !parseAppApiUrl(req.url)) {
    return next(req);
  }
  // HttpRequest objects are immutable; clone() returns a modified copy.
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
