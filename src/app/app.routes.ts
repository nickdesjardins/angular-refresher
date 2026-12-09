import { Routes } from '@angular/router';

/**
 * Top-level routes. Every feature is lazy-loaded: the import() call becomes a separate JavaScript
 * chunk that is downloaded the first time someone navigates there.
 *
 * THEN (older Angular): `loadChildren: './signals/signals.module#SignalsModule'`, a magic string
 * pointing at an NgModule that had its own RouterModule.forChild(...).
 * NOW: `loadComponent` for a single standalone component, or `loadChildren` returning a plain
 * `Routes` array for a feature with child routes (see features/routing/routing.routes.ts).
 *
 * `title` feeds PageTitleStrategy (core/a11y/page-title-strategy.ts).
 * How each path is rendered on the server is configured separately in app.routes.server.ts.
 */
export const routes: Routes = [
  {
    path: '',
    title: 'Big-Picture Overview',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'signals',
    title: 'Signals & State Lab',
    loadComponent: () => import('./features/signals/signals-lab').then((m) => m.SignalsLab),
  },
  {
    path: 'control-flow',
    title: 'Control Flow & Deferrable Views',
    loadComponent: () =>
      import('./features/control-flow/control-flow-lab').then((m) => m.ControlFlowLab),
  },
  {
    path: 'forms',
    title: 'Forms Lab: Signal Forms & Reactive Forms',
    loadComponent: () => import('./features/forms/forms-lab').then((m) => m.FormsLab),
  },
  {
    path: 'routing',
    title: 'Routing, Guards, Resolvers & Interceptors',
    loadChildren: () =>
      import('./features/routing/routing.routes').then((m) => m.ROUTING_LAB_ROUTES),
  },
  {
    path: 'rxjs',
    title: 'RxJS Interop & Async Data',
    loadComponent: () => import('./features/rxjs/rxjs-lab').then((m) => m.RxjsLab),
  },
  {
    path: 'di',
    title: 'Dependency Injection & Styling',
    loadComponent: () => import('./features/di/di-lab').then((m) => m.DiLab),
  },
  {
    path: 'then-vs-now',
    title: 'Then → Now Cheat Sheet',
    loadComponent: () => import('./features/reference/then-vs-now').then((m) => m.ThenVsNow),
  },
  {
    path: 'testing',
    title: 'Testing Guide',
    loadComponent: () => import('./features/reference/testing-guide').then((m) => m.TestingGuide),
  },
  {
    path: '**',
    title: 'Page Not Found',
    loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFound),
  },
];
