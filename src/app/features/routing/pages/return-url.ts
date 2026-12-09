const LAB_ROOT = '/routing';
const PARSE_BASE = 'http://return-url.invalid';

/**
 * Returns `returnUrl` when it is safe to navigate to after signing in, otherwise `null`.
 *
 * Only same-app URLs inside the lab are accepted (`/routing`, `/routing/...`, with an optional
 * query string or fragment). That rules out open redirects such as `https://evil.example`,
 * protocol-relative `//evil.example`, backslash tricks and `/routing/../elsewhere`.
 * Parsing with `new URL()` and comparing the origin/normalised path does the heavy lifting.
 */
export function safeReturnUrl(returnUrl: string | undefined): string | null {
  if (!returnUrl || !returnUrl.startsWith('/') || returnUrl.startsWith('//') || returnUrl.includes('\\')) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(returnUrl, PARSE_BASE);
  } catch {
    return null;
  }
  const insideLab = parsed.pathname === LAB_ROOT || parsed.pathname.startsWith(`${LAB_ROOT}/`);
  if (parsed.origin !== PARSE_BASE || !insideLab) {
    return null;
  }
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
