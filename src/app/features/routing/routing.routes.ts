import { Routes } from '@angular/router';
import { DraftStore } from './draft-store';
import { adminOnlyMatch } from './guards/admin-only-match';
import { authGuard } from './guards/auth-guard';
import { unsavedChangesGuard } from './guards/unsaved-changes-guard';
import { featureResolver, featureTitleResolver } from './resolvers/feature-resolver';

/**
 * Child routes of /routing. app.routes.ts lazy-loads this file with
 *   loadChildren: () => import('./features/routing/routing.routes').then((m) => m.ROUTING_LAB_ROUTES)
 *
 * THEN (older Angular): a RoutingLabModule importing RouterModule.forChild(routes), loaded through
 * the magic string './routing/routing.module#RoutingLabModule', with every guard and resolver class
 * listed in the module's `providers`.
 * NOW: a plain Routes array. Guards and resolvers are functions referenced directly, and every
 * page is its own lazy chunk (loadComponent).
 *
 * withComponentInputBinding() (app.config.ts) binds path params, query params, static `data` and
 * resolved data to the routed component's input()s with the same name.
 */
export const ROUTING_LAB_ROUTES: Routes = [
  {
    path: '',
    // The lab shell: navigation, the interceptor control panel, the logs and a nested outlet.
    loadComponent: () => import('./routing-lab').then((m) => m.RoutingLab),
    // Route-level providers: the router creates an EnvironmentInjector for this route and its
    // children (see draft-store.ts).
    providers: [DraftStore],
    children: [
      // pathMatch 'full': an empty path is a prefix of every URL, so a prefix match would loop.
      { path: '', pathMatch: 'full', redirectTo: 'features' },
      {
        // Query params (?q=&category=&sort=) arrive as inputs.
        path: 'features',
        title: 'Feature catalogue · Routing lab',
        loadComponent: () => import('./pages/feature-list').then((m) => m.FeatureList),
      },
      {
        // The :id path param AND the resolved feature arrive as inputs.
        path: 'features/:id',
        title: featureTitleResolver,
        resolve: { feature: featureResolver },
        loadComponent: () => import('./pages/feature-detail').then((m) => m.FeatureDetail),
      },
      {
        // Two configs share the "admin" path. canMatch picks the first one for admins only;
        // everyone else falls through to the next config, protected by authGuard.
        // Static `data` tells the component which config matched.
        path: 'admin',
        title: 'Admin area (admin route) · Routing lab',
        canMatch: [adminOnlyMatch],
        data: { variant: 'admin' },
        loadComponent: () => import('./pages/admin-panel').then((m) => m.AdminPanel),
      },
      {
        path: 'admin',
        title: 'Admin area · Routing lab',
        canActivate: [authGuard],
        data: { variant: 'signed-in' },
        loadComponent: () => import('./pages/admin-panel').then((m) => m.AdminPanel),
      },
      {
        path: 'login',
        title: 'Sign in · Routing lab',
        loadComponent: () => import('./pages/login-page').then((m) => m.LoginPage),
      },
      {
        path: 'editor',
        title: 'Draft editor · Routing lab',
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () => import('./pages/draft-editor').then((m) => m.DraftEditor),
      },
    ],
  },
];
