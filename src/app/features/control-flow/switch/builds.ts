/**
 * How the build board renders its data. A CLOSED union: the @switch over it ends with
 * `@default never;`, so adding a fourth mode without a matching @case is a compile error.
 */
export type ViewMode = 'cards' | 'table' | 'list';

export interface ViewModeOption {
  readonly value: ViewMode;
  readonly label: string;
}

export const VIEW_MODES: readonly ViewModeOption[] = [
  { value: 'cards', label: 'Cards' },
  { value: 'table', label: 'Table' },
  { value: 'list', label: 'Compact list' },
];

/**
 * A CI build as an API would send it. `status` is a plain string on purpose: a server can start
 * sending statuses this UI does not know yet, which is exactly what a real `@default` block is for.
 */
export interface Build {
  readonly id: number;
  readonly branch: string;
  readonly title: string;
  readonly status: string;
  readonly duration: string;
}

export const RECENT_BUILDS: readonly Build[] = [
  { id: 131, branch: 'main', title: 'Migrate templates to @if and @for', status: 'passed', duration: '2 min 41 s' },
  { id: 132, branch: 'feat/defer-chart', title: 'Defer the feature chart', status: 'running', duration: '1 min so far' },
  { id: 133, branch: 'fix/track-by-id', title: 'Track list rows by id', status: 'failed', duration: '1 min 12 s' },
  { id: 134, branch: 'chore/angular-22', title: 'Update to Angular 22.3', status: 'queued', duration: 'not started' },
  { id: 135, branch: 'feat/let-totals', title: 'Use @let for order totals', status: 'cancelled', duration: '35 s' },
  { id: 136, branch: 'docs/readme', title: 'Explain the lab structure', status: 'skipped', duration: 'not run' },
];
