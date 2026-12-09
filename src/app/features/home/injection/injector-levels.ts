/** Data for the injector-hierarchy diagram. `backticks` mark inline code. */

export type InjectorLevelId = 'platform' | 'root' | 'route' | 'element';

export interface InjectorLevel {
  readonly id: InjectorLevelId;
  readonly name: string;
  readonly createdBy: string;
  readonly holds: string;
}

/** Outermost first: each level is the parent of the next one. */
export const INJECTOR_LEVELS: readonly InjectorLevel[] = [
  {
    id: 'platform',
    name: 'Platform injector',
    createdBy: 'Created by `bootstrapApplication()`, or reused if another app already created one on the page.',
    holds: 'Platform services such as `DOCUMENT` and `PLATFORM_ID`.',
  },
  {
    id: 'root',
    name: 'Root environment injector',
    createdBy: 'Created by `bootstrapApplication()` from `appConfig.providers`.',
    holds: 'Everything in app.config.ts (`Router`, the interceptors, `TitleStrategy`...) plus every `@Service()` / `providedIn: \'root\'` class, created on first use: `ActivityLog`, `AuthStore`, `HttpClient`.',
  },
  {
    id: 'route',
    name: 'Route environment injectors',
    createdBy: 'One per route that declares `providers: [...]`, created the first time a navigation matches that route.',
    holds: 'Services shared by a group of routes, such as one lazy feature. The `/` route of this page declares none.',
  },
  {
    id: 'element',
    name: 'Element injectors',
    createdBy:
      'Created implicitly for each element in a template. They stay empty unless a component or directive on that element declares `providers` or `viewProviders`.',
    holds: 'Per-instance services. On this page: the `ClickCounter` of the live demo below.',
  },
];

export interface TokenLookup {
  readonly id: string;
  /** What is passed to `inject()`. */
  readonly token: string;
  /** Where the lookup succeeds, or `null` when nothing provides the token. */
  readonly foundAt: InjectorLevelId | null;
  readonly explanation: string;
}

/** Lookups as seen from the live demo component, `<app-injector-demo>`, on the `/` route. */
export const TOKEN_LOOKUPS: readonly TokenLookup[] = [
  {
    id: 'click-counter',
    token: 'ClickCounter',
    foundAt: 'element',
    explanation:
      'Found right away: `<app-injector-demo>` lists it in its own `providers`, so every instance of that component gets its own counter.',
  },
  {
    id: 'activity-log',
    token: 'ActivityLog',
    foundAt: 'root',
    explanation:
      'No element provides it and the `/` route has no injector of its own, so the lookup reaches the root injector, where `@Service()` registered it. One instance, shared by every lab.',
  },
  {
    id: 'router',
    token: 'Router',
    foundAt: 'root',
    explanation: 'Provided by `provideRouter(routes)` in app.config.ts.',
  },
  {
    id: 'http-client',
    token: 'HttpClient',
    foundAt: 'root',
    explanation:
      '`HttpClient` is `providedIn: \'root\'` out of the box; `provideHttpClient(withInterceptors([...]))` in app.config.ts only configures it.',
  },
  {
    id: 'document',
    token: 'DOCUMENT',
    foundAt: 'platform',
    explanation:
      'Provided by the platform: the real `document` in the browser, a server-side DOM during prerendering. Injecting it instead of using the global keeps code SSR-safe.',
  },
  {
    id: 'not-provided',
    token: 'NotProvided',
    foundAt: null,
    explanation:
      'Nothing provides it. Past the platform injector sits the null injector, which throws NG0201 ("No provider found"), unless the call was `inject(NotProvided, { optional: true })`, which returns `null` instead.',
  },
];

export type LookupStepState = 'found' | 'no-provider' | 'no-injector' | 'not-reached';

/**
 * The state of each level for a lookup, innermost (element) first: the order `inject()` searches.
 * Pure function, so the diagram is easy to test and to reason about.
 */
export function lookupPath(
  lookup: TokenLookup,
  levelsWithoutInjector: readonly InjectorLevelId[] = ['route'],
): readonly { readonly level: InjectorLevelId; readonly state: LookupStepState }[] {
  const order: readonly InjectorLevelId[] = ['element', 'route', 'root', 'platform'];
  let found = false;
  return order.map((level) => {
    if (found) {
      return { level, state: 'not-reached' as const };
    }
    if (level === lookup.foundAt) {
      found = true;
      return { level, state: 'found' as const };
    }
    return {
      level,
      state: levelsWithoutInjector.includes(level) ? ('no-injector' as const) : ('no-provider' as const),
    };
  });
}
