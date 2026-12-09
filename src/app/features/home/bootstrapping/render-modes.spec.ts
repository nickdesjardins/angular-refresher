import { RenderMode } from '@angular/ssr';
import { routes } from '../../../app.routes';
import { serverRoutes } from '../../../app.routes.server';
import {
  describeRenderModes,
  matchServerRule,
  SERVER_RENDER_RULES,
  ServerRenderRule,
} from './render-modes';

describe('render modes', () => {
  it('mirrors app.routes.server.ts exactly (drift guard)', () => {
    // Specs may import server code; the browser bundle may not, hence the mirror.
    const real = serverRoutes.map((route) => ({
      path: route.path,
      renderMode: RenderMode[route.renderMode],
    }));
    expect(real).toEqual(SERVER_RENDER_RULES);
  });

  it('matches this app\'s URLs like @angular/ssr does', () => {
    const modeOf = (url: string) => matchServerRule(url, SERVER_RENDER_RULES)?.renderMode;

    expect(modeOf('/')).toBe('Prerender');
    expect(modeOf('/signals')).toBe('Prerender');
    expect(modeOf('/routing')).toBe('Client');
    expect(modeOf('/routing/features/signal-inputs?q=x')).toBe('Client');
    expect(modeOf('/rxjs')).toBe('Client');
    expect(modeOf('/no-such-page')).toBe('Server');
  });

  it('prefers an exact segment over a parameter over **, whatever the order', () => {
    const rules: ServerRenderRule[] = [
      { path: '**', renderMode: 'Server' },
      { path: 'products/:id', renderMode: 'Client' },
      { path: 'products/featured', renderMode: 'Prerender' },
    ];

    expect(matchServerRule('/products/featured', rules)?.path).toBe('products/featured');
    expect(matchServerRule('/products/42', rules)?.path).toBe('products/:id');
    expect(matchServerRule('/products/42/reviews', rules)?.path).toBe('**');
  });

  it('lets a trailing ** match the parent path itself', () => {
    const rules: ServerRenderRule[] = [{ path: 'docs/**', renderMode: 'Server' }];

    expect(matchServerRule('/docs', rules)?.path).toBe('docs/**');
    expect(matchServerRule('/blog', rules)).toBeUndefined();
  });

  it('joins the real route table with the server rules', () => {
    const rows = describeRenderModes(routes, SERVER_RENDER_RULES);
    const byUrl = new Map(rows.map((row) => [row.url, row]));

    expect(rows.some((row) => row.url.includes('**'))).toBe(false);
    expect(byUrl.get('/')).toMatchObject({
      title: 'Big-Picture Overview',
      loadedWith: 'loadComponent',
      rule: { path: '', renderMode: 'Prerender' },
    });
    expect(byUrl.get('/routing')).toMatchObject({
      loadedWith: 'loadChildren',
      hasChildPages: true,
      rule: { path: 'routing', renderMode: 'Client' },
    });
    expect(byUrl.get('/rxjs')?.rule?.renderMode).toBe('Client');
  });
});
