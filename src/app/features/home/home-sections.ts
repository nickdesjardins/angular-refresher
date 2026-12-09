/** One top-level section of the overview page, linked from the in-page table of contents. */
export interface HomeSection {
  /** Anchor id (`/#id`), passed to `<app-demo-section sectionId>`. */
  readonly id: string;
  /** The section's <h2>, also the table-of-contents label. */
  readonly title: string;
  readonly summary: string;
}

/**
 * Single source of truth for the page outline: the table of contents and the sections read the same
 * objects, so a link can never point at an id that does not exist (home.spec.ts checks it).
 */
export const HOME_SECTIONS = {
  architecture: {
    id: 'architecture',
    title: 'How the pieces fit together',
    summary:
      'Eight building blocks, one app. Pick one to see what it does, how it connects to the others, where it lives in this project and which lab shows it in action.',
  },
  bootstrapping: {
    id: 'bootstrapping',
    title: 'Bootstrapping walk-through',
    summary:
      'From ng build to an interactive page: the real entry files of this app, the boot sequence, and how each route is rendered.',
  },
  injection: {
    id: 'dependency-injection',
    title: 'Dependency injection',
    summary:
      'Where inject() finds things: the injector hierarchy, and a live component that uses two root singletons and one service of its own.',
  },
  reactivity: {
    id: 'signals-and-change-detection',
    title: 'Signals and change detection',
    summary:
      'Signals tell Angular exactly what changed, which is what let it drop zone.js. Poke a reactive graph, then prove the zoneless rules yourself.',
  },
  routing: {
    id: 'routing',
    title: 'Routing at a glance',
    summary:
      'Lazy routes, guards and resolvers as plain functions, and route data delivered straight into component inputs.',
  },
  tooling: {
    id: 'testing-and-tooling',
    title: 'Testing and tooling',
    summary:
      'One CLI, three builders: esbuild for production builds, Vite for the dev server, Vitest for unit tests.',
  },
  tour: {
    id: 'lab-tour',
    title: 'Tour the labs',
    summary:
      'Each lab pairs live demos with "Then (older Angular) vs Now (Angular 22)" comparisons. The suggested order is top to bottom.',
  },
} as const satisfies Record<string, HomeSection>;

/** Table-of-contents entries, in page order. */
export const HOME_TOC: readonly HomeSection[] = Object.values(HOME_SECTIONS);
