import {
  afterNextRender,
  assertInInjectionContext,
  DestroyRef,
  inject,
  Service,
  Signal,
  signal,
} from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';

/**
 * Hands out readable instance numbers (#1, #2, ...) so the demos can show WHICH instance a
 * component received.
 *
 * Why a root service instead of a module-level `let count = 0`? Module state outlives an app: a
 * Node process that server-renders many pages would keep counting, while the browser starts again
 * at 1. A root service is created once per application (once per server render, once in the
 * browser), so the prerendered HTML and the hydrated page show the same numbers.
 */
@Service()
export class InstanceTracker {
  private readonly issued = new Map<string, number>();

  next(kind: string): number {
    const number = (this.issued.get(kind) ?? 0) + 1;
    this.issued.set(kind, number);
    return number;
  }
}

/** What both counters have in common, so a component can work with either one. */
export interface Counter {
  readonly kind: 'RootCounter' | 'ScopedCounter';
  readonly id: number;
  readonly count: Signal<number>;
  /** `source` says who clicked, for the DI events log. */
  increment(source: string): void;
}

/**
 * The app-wide counter.
 *
 * `@Service()` (new in v22) = `@Injectable({ providedIn: 'root' })`: provided in the root injector
 * automatically, created lazily the first time something injects it, one instance for the whole app,
 * and tree-shaken out of the bundle if nothing does. Its own dependencies come from `inject()`
 * (@Service does not support constructor parameters).
 */
@Service()
export class RootCounter implements Counter {
  readonly kind = 'RootCounter';
  readonly id = inject(InstanceTracker).next('RootCounter');
  private readonly log = inject(ActivityLog);
  private readonly _count = signal(0);
  readonly count = this._count.asReadonly();

  increment(source: string): void {
    this._count.update((value) => value + 1);
    this.log.add('di', `${source}: RootCounter #${this.id} is now ${this._count()} everywhere`);
  }
}

/**
 * A component-scoped counter.
 *
 * `autoProvided: false` means there is NO root provider. A component must list it in its
 * `providers`; every instance of that component then gets its own ScopedCounter, shared by
 * everything in that component's template, and destroyed together with the component.
 */
@Service({ autoProvided: false })
export class ScopedCounter implements Counter {
  readonly kind = 'ScopedCounter';
  readonly id = inject(InstanceTracker).next('ScopedCounter');
  private readonly log = inject(ActivityLog);
  private readonly _count = signal(0);
  readonly count = this._count.asReadonly();

  constructor() {
    // DestroyRef gives a service the same cleanup hook a component has. Here it fires when the
    // component that provides this service is destroyed. THEN: implement ngOnDestroy().
    inject(DestroyRef).onDestroy(() =>
      this.log.add('di', `ScopedCounter #${this.id} destroyed together with its panel`, 'warn'),
    );
    // afterNextRender() never runs on the server and runs after hydration in the browser. Logging
    // here (instead of directly) keeps the prerendered HTML identical to the first client render.
    afterNextRender(() =>
      this.log.add('di', `ScopedCounter #${this.id} created for a new panel`, 'success'),
    );
  }

  increment(source: string): void {
    this._count.update((value) => value + 1);
    this.log.add('di', `${source}: ScopedCounter #${this.id} is now ${this._count()} (this panel only)`);
  }
}

/**
 * Inject helper: the nearest ScopedCounter if an ancestor component provides one, otherwise the
 * app-wide RootCounter.
 *
 * A plain function that calls inject() can be used anywhere inject() itself works (field
 * initializers, constructors, factories, runInInjectionContext). It is the composable replacement
 * for base classes and "helper services". `assertInInjectionContext()` turns a misuse into an
 * NG0203 error that names this function instead of a confusing one about the token inside it.
 */
export function injectCounter(): Counter {
  assertInInjectionContext(injectCounter);
  return inject(ScopedCounter, { optional: true }) ?? inject(RootCounter);
}
