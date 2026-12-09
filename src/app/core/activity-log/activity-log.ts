import { computed, Service, signal } from '@angular/core';

/** Where a log entry came from. Labs filter the shared log by these sources. */
export type LogSource =
  | 'app'
  | 'router'
  | 'guard'
  | 'resolver'
  | 'http'
  | 'server'
  | 'signals'
  | 'effect'
  | 'forms'
  | 'rxjs'
  | 'di'
  | 'defer'
  | 'lifecycle';

export type LogLevel = 'info' | 'success' | 'warn' | 'error';

export interface LogEntry {
  readonly id: number;
  readonly source: LogSource;
  readonly level: LogLevel;
  readonly message: string;
  /** Milliseconds since the log service was created (roughly: since the app started). */
  readonly at: number;
}

/** Oldest entries are dropped beyond this many, so a long session stays fast. */
export const MAX_LOG_ENTRIES = 250;

/**
 * App-wide event log that makes the framework's work visible: guards, resolvers, interceptors,
 * effects and more write here, and `<app-activity-log-panel>` renders it.
 *
 * `@Service()` (new in v22) is shorthand for `@Injectable({ providedIn: 'root' })`: one lazily
 * created, tree-shakable singleton, using `inject()` for its own dependencies (constructor
 * injection is not supported by @Service).
 *
 * State is a private writable signal exposed read-only — the classic "signal store" shape:
 *   private writable signal  →  public asReadonly() / computed() views  →  methods that update().
 *
 * Note: never call `add()` from inside a `computed()` (writing signals there throws NG0600), and
 * never read `entries()` inside an effect that also calls `add()` (infinite loop).
 */
@Service()
export class ActivityLog {
  private readonly origin = performance.now();
  private nextId = 1;
  private readonly _entries = signal<readonly LogEntry[]>([]);

  /** All entries, oldest first. */
  readonly entries = this._entries.asReadonly();
  readonly count = computed(() => this._entries().length);

  add(source: LogSource, message: string, level: LogLevel = 'info'): void {
    const entry: LogEntry = {
      id: this.nextId++,
      source,
      level,
      message,
      at: Math.round(performance.now() - this.origin),
    };
    // Immutable update: create a new array so signal consumers see a new reference.
    this._entries.update((list) => [...list.slice(-(MAX_LOG_ENTRIES - 1)), entry]);
  }

  /** Clears everything, or only entries from the given sources. */
  clear(sources?: readonly LogSource[]): void {
    if (!sources || sources.length === 0) {
      this._entries.set([]);
      return;
    }
    this._entries.update((list) => list.filter((entry) => !sources.includes(entry.source)));
  }
}
