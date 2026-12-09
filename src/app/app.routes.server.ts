import { RenderMode, ServerRoute } from '@angular/ssr';

/**
 * Hybrid rendering: how each URL is rendered when served by the Node server (`npm run build`
 * then `npm run serve:ssr:angular-refresher`). That server answers only Host headers listed in
 * angular.json (`security.allowedHosts`, bare hostnames such as `localhost`; any port) or in the
 * NG_ALLOWED_HOSTS environment variable, so add the real domain before deploying; other hosts get
 * HTTP 400 (SSRF protection).
 *
 * Matching goes by specificity, not by array order: for each URL segment an exact path beats a
 * `:param` or `*`, which beats `**`. A trailing `**` also matches its parent path, so the `routing`
 * entry is redundant; it stays for readability.
 *
 * - RenderMode.Prerender: HTML generated once at BUILD time (static site generation). Ideal for
 *   pages that look the same for every visitor: the overview (`''`), the Signals, Control flow,
 *   Forms and DI labs, the cheat sheet (`then-vs-now`) and the testing guide.
 * - RenderMode.Server: HTML generated per REQUEST on the server. Used for the `**` catch-all, so
 *   a URL that matches no other rule gets the NotFound page with a real HTTP 404 status.
 * - RenderMode.Client: the server sends the plain index.html (an empty <app-root>) and the browser
 *   renders the whole page (classic SPA).
 *
 * The Routing & HTTP lab and the RxJS lab are client-rendered on purpose. Their guards and data
 * depend on the in-browser session (AuthStore) and on live interceptor logs; prerendering them
 * would bake a build-time guard result and build-time HTTP calls into static HTML.
 *
 * Whatever the mode, after the first page load the app behaves as a normal SPA: later navigations
 * are rendered in the browser.
 */
export const serverRoutes: ServerRoute[] = [
  { path: 'routing', renderMode: RenderMode.Client },
  { path: 'routing/**', renderMode: RenderMode.Client },
  { path: 'rxjs', renderMode: RenderMode.Client },
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'signals', renderMode: RenderMode.Prerender },
  { path: 'control-flow', renderMode: RenderMode.Prerender },
  { path: 'forms', renderMode: RenderMode.Prerender },
  { path: 'di', renderMode: RenderMode.Prerender },
  { path: 'then-vs-now', renderMode: RenderMode.Prerender },
  { path: 'testing', renderMode: RenderMode.Prerender },
  // Any URL the rules above do not match is the NotFound page. It is rendered per request because
  // only RenderMode.Server provides RESPONSE_INIT, which lets NotFound answer with HTTP 404. A
  // Prerender `**` without getPrerenderParams produces no HTML, so the Node server would pass the
  // URL on to Express.
  { path: '**', renderMode: RenderMode.Server },
];
