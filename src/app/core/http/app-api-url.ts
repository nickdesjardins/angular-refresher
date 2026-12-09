/**
 * Placeholder origin used only to parse the app's relative request URLs with the URL API
 * ('/api/features?q=x' → pathname '/api/features', searchParams q=x). Nothing is ever sent to it.
 */
const PLACEHOLDER_ORIGIN = 'http://fake-api.local';

/**
 * Parses a request URL and returns it only if it targets THIS app's API: a relative URL under
 * `/api/`. Absolute URLs such as `https://other.example/api/x` belong to someone else, so they
 * never receive the bearer token and are never answered by the fake backend.
 *
 * App interceptors always see the relative URLs the app wrote, even during server-side rendering:
 * the server's relative-to-absolute URL rewriting is a root interceptor that runs after them.
 */
export function parseAppApiUrl(requestUrl: string): URL | null {
  const url = new URL(requestUrl, PLACEHOLDER_ORIGIN);
  return url.origin === PLACEHOLDER_ORIGIN && url.pathname.startsWith('/api/') ? url : null;
}
