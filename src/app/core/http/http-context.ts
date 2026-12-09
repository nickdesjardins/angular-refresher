import { HttpContextToken } from '@angular/common/http';

/**
 * HttpContextTokens carry per-request metadata to interceptors without polluting headers or URLs.
 *
 *   http.get(url, { context: new HttpContext().set(SKIP_ACTIVITY_LOG, true) })
 *
 * Each token declares its own default value, returned when a request doesn't set it.
 */

/** Set to `true` to keep a request out of the activity log (e.g. a noisy poller). */
export const SKIP_ACTIVITY_LOG = new HttpContextToken<boolean>(() => false);

/** How many times `retryInterceptor` may retry a failed GET (5xx or network error). */
export const MAX_RETRIES = new HttpContextToken<number>(() => 1);
