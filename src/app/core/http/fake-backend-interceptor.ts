import {
  HttpErrorResponse,
  HttpEvent,
  HttpInterceptorFn,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { defer, map, Observable, timer } from 'rxjs';
import { ActivityLog } from '../activity-log/activity-log';
import { ApiError } from './api-models';
import { parseAppApiUrl } from './app-api-url';
import { echoDelayMs, FakeApiReply, handleFakeApiRequest } from './fake-api';
import { HttpLabSettings } from './http-lab-settings';

const STATUS_TEXT: Readonly<Record<number, string>> = {
  200: 'OK',
  201: 'Created',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  422: 'Unprocessable Entity',
  500: 'Internal Server Error',
  503: 'Service Unavailable',
};

/**
 * The LAST interceptor in the chain: it answers the app's own `/api/...` requests itself, using
 * the pure `handleFakeApiRequest()` function plus simulated latency, so the app needs no real
 * server. Other URLs, including absolute ones on other origins, fall through to the real backend
 * with `next(req)`.
 *
 * In a real application you would delete this interceptor; nothing else needs to change, because
 * components and services only talk to HttpClient. That is the point of interceptors: cross-cutting
 * behaviour lives in the HTTP pipeline, not in the code that makes requests.
 */
export const fakeBackendInterceptor: HttpInterceptorFn = (req, next) => {
  const url = parseAppApiUrl(req.urlWithParams);
  if (!url) {
    return next(req);
  }

  // inject() must be called synchronously in the interceptor body (its injection context),
  // never inside the RxJS callbacks below.
  const settings = inject(HttpLabSettings);
  const log = inject(ActivityLog);

  // defer() builds the reply when the Observable is *subscribed*, keeping it "cold": if an
  // interceptor upstream (retryInterceptor) re-subscribes, the request really runs again.
  return defer((): Observable<HttpEvent<unknown>> => {
    const injectedFailure = settings.consumeFailure();
    const reply: FakeApiReply = injectedFailure
      ? simulatedOutage(req.method, url)
      : handleFakeApiRequest({
          method: req.method,
          path: url.pathname,
          query: url.searchParams,
          authorization: req.headers.get('Authorization'),
          body: req.body,
        });

    if (injectedFailure) {
      log.add('server', `Injected 503 Service Unavailable for ${req.method} ${url.pathname}`, 'warn');
    }

    // timer() is cancelled automatically when the subscriber unsubscribes, so switchMap()
    // and resource() cancellation really abort the "request".
    return timer(reply.delayMs ?? settings.latencyMs()).pipe(map(() => toHttpResponse(req, reply)));
  });
};

/**
 * The 503 sent while failure mode is on (HttpLabSettings.failureMode, switched by the Routing and
 * RxJS labs). GET /api/echo keeps the delay it asked for, so timing demos still finish in order.
 */
function simulatedOutage(method: string, url: URL): FakeApiReply {
  const body: ApiError = { message: "Simulated outage: the fake backend's failure mode is on." };
  const isEcho = method === 'GET' && url.pathname === '/api/echo';
  return isEcho ? { status: 503, body, delayMs: echoDelayMs(url.searchParams) } : { status: 503, body };
}

function toHttpResponse(req: HttpRequest<unknown>, reply: FakeApiReply): HttpResponse<unknown> {
  const statusText = STATUS_TEXT[reply.status] ?? (reply.status >= 400 ? 'Error' : 'OK');
  if (reply.status >= 400) {
    // Throwing inside map() turns into an error notification, exactly like a real failed request.
    throw new HttpErrorResponse({
      status: reply.status,
      statusText,
      url: req.urlWithParams,
      error: reply.body,
    });
  }
  return new HttpResponse({ status: reply.status, statusText, url: req.urlWithParams, body: reply.body });
}
