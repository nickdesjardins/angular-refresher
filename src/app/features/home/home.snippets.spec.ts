import { RenderMode } from '@angular/ssr';
import { routes } from '../../app.routes';
import { serverRoutes } from '../../app.routes.server';
import { BOOT_APP_ROUTES, BOOT_SERVER_ROUTES } from './home.snippets';

/**
 * The bootstrapping walk-through shows copies of the real files as strings. These checks fail when
 * a route is added, renamed or re-titled without updating the copy shown on the page.
 */
describe('home snippets (drift guard for the mirrored route files)', () => {
  it('BOOT_APP_ROUTES lists the real routes, in order', () => {
    const shown = [...BOOT_APP_ROUTES.matchAll(/path: '([^']*)',\s*title: '([^']*)'/g)].map(([, path, title]) => ({
      path,
      title,
    }));

    expect(shown).toEqual(routes.map((route) => ({ path: route.path, title: route.title })));
  });

  it('BOOT_SERVER_ROUTES lists the real server routes, in order', () => {
    const shown = [...BOOT_SERVER_ROUTES.matchAll(/\{ path: '([^']*)', renderMode: RenderMode\.(\w+) \}/g)].map(
      ([, path, mode]) => ({ path, mode }),
    );

    expect(shown).toEqual(serverRoutes.map((route) => ({ path: route.path, mode: RenderMode[route.renderMode] })));
  });
});
