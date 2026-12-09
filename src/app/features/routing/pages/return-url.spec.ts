import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it.each([
    ['/routing', '/routing'],
    ['/routing/admin', '/routing/admin'],
    ['/routing/features?q=signal&sort=version#top', '/routing/features?q=signal&sort=version#top'],
    // Dot segments are resolved first, and the result is what gets checked.
    ['/routing/features/../admin', '/routing/admin'],
  ])('accepts %s', (returnUrl, expected) => {
    expect(safeReturnUrl(returnUrl)).toBe(expected);
  });

  it.each([
    undefined,
    '',
    'routing/admin', // relative
    'https://evil.example/routing', // another origin
    '//evil.example/routing', // protocol-relative: another origin too
    '/\\evil.example', // browsers treat \ like /
    '/signals', // inside the app, but outside the lab
    '/routing-elsewhere', // only shares a prefix with /routing
    '/routing/../signals', // leaves the lab once normalised
    '/routing/%2e%2e/signals', // an encoded ".." is still a dot segment
  ])('rejects %s', (returnUrl) => {
    expect(safeReturnUrl(returnUrl)).toBeNull();
  });
});
