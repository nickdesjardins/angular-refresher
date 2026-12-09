import {
  BOOT_APP_CONFIG,
  BOOT_APP_CONFIG_SERVER,
  BOOT_APP_ROUTES,
  BOOT_MAIN,
  BOOT_MAIN_SERVER,
  BOOT_SERVER_ROUTES,
} from '../home.snippets';

export type BootSide = 'browser' | 'server';

export interface BootFile {
  readonly id: string;
  readonly path: string;
  readonly side: BootSide;
  /** When the file's code runs. */
  readonly when: string;
  /** What it is responsible for (`backticks` = inline code). */
  readonly role: string;
  readonly code: string;
}

/** The six files that start this app, in the order you would read them. */
export const BOOT_FILES: readonly BootFile[] = [
  {
    id: 'main',
    path: 'src/main.ts',
    side: 'browser',
    when: 'Runs first in the browser.',
    role: 'Calls `bootstrapApplication(App, appConfig)`: creates the platform and the root environment injector, then creates the root component `App` and hydrates the server-rendered HTML.',
    code: BOOT_MAIN,
  },
  {
    id: 'app-config',
    path: 'src/app/app.config.ts',
    side: 'browser',
    when: 'Read once at bootstrap, in the browser and (merged) on the server.',
    role: 'The app-wide providers: zoneless change detection, the router and its features, `HttpClient` with its interceptor chain, and hydration with event replay.',
    code: BOOT_APP_CONFIG,
  },
  {
    id: 'app-routes',
    path: 'src/app/app.routes.ts',
    side: 'browser',
    when: 'Used by the router on every navigation, and by ng build to discover pages to prerender.',
    role: 'Maps URL paths to lazily loaded components. Each `import()` becomes its own JavaScript chunk.',
    code: BOOT_APP_ROUTES,
  },
  {
    id: 'main-server',
    path: 'src/main.server.ts',
    side: 'server',
    when: 'Runs on the server: during ng build (prerendering) and per request for Server routes.',
    role: 'Exports a bootstrap function instead of calling it. The `BootstrapContext` argument carries the platform that the server created for this particular render, so separate renders never share one.',
    code: BOOT_MAIN_SERVER,
  },
  {
    id: 'app-config-server',
    path: 'src/app/app.config.server.ts',
    side: 'server',
    when: 'Server only.',
    role: 'Adds `provideServerRendering(withRoutes(serverRoutes))` on top of `appConfig` with `mergeApplicationConfig()`.',
    code: BOOT_APP_CONFIG_SERVER,
  },
  {
    id: 'server-routes',
    path: 'src/app/app.routes.server.ts',
    side: 'server',
    when: 'Read by ng build (what to prerender) and by the server (how to answer each URL).',
    role: 'Chooses `RenderMode.Prerender`, `Server` or `Client` per route path.',
    code: BOOT_SERVER_ROUTES,
  },
];
