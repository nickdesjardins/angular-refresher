export interface NavItem {
  /** Absolute router path. */
  readonly path: string;
  readonly label: string;
  /** One-line description, used by the overview page's tour cards. */
  readonly description: string;
  /** Match the URL exactly when highlighting the active link (only needed for "/"). */
  readonly exact: boolean;
}

/** Primary navigation, in the suggested learning order. */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    path: '/',
    label: 'Big-picture overview',
    description:
      'How bootstrapping, dependency injection, signals, routing, change detection and testing fit together.',
    exact: true,
  },
  {
    path: '/signals',
    label: 'Signals & state',
    description:
      'signal(), computed(), effect(), linkedSignal(), input(), output() and model() in a live playground.',
    exact: false,
  },
  {
    path: '/control-flow',
    label: 'Control flow & @defer',
    description:
      '@if, @for, @switch and @let, plus deferrable views with placeholder, loading and error states.',
    exact: false,
  },
  {
    path: '/forms',
    label: 'Forms',
    description: 'Signal Forms (stable in v22) next to typed Reactive Forms, with validation and submission.',
    exact: false,
  },
  {
    path: '/routing',
    label: 'Routing & HTTP',
    description:
      'Lazy routes, params as inputs, functional guards and resolvers, and an interceptor chain you can watch.',
    exact: false,
  },
  {
    path: '/rxjs',
    label: 'RxJS interop & async',
    description:
      'Where streams still shine, toSignal() and toObservable(), and resource()/httpResource() states.',
    exact: false,
  },
  {
    path: '/di',
    label: 'DI & styling',
    description: 'inject(), @Service(), hierarchical providers, injection tokens and scoped component styles.',
    exact: false,
  },
  {
    path: '/then-vs-now',
    label: 'Then → now cheat sheet',
    description: 'Older Angular patterns mapped to their Angular 22 replacements.',
    exact: false,
  },
  {
    path: '/testing',
    label: 'Testing guide',
    description: 'How the Vitest + TestBed specs in this project are written, with patterns to copy.',
    exact: false,
  },
];
