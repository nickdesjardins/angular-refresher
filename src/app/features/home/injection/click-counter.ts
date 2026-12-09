import { inject, Service, signal } from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';

/**
 * A deliberately component-scoped service.
 *
 * `@Service({ autoProvided: false })` means "do NOT register me in the root injector": a component
 * (or route) must list it in `providers`, and each such provider creates its own instance. The
 * instance lives exactly as long as the component that provides it, so leaving the page and coming
 * back starts again from zero.
 *
 * THEN (older Angular): `@Injectable()` + `providers: [ClickCounterService]` on the component, with
 * dependencies injected through the constructor.
 */
@Service({ autoProvided: false })
export class ClickCounter {
  // A component-scoped service can still inject root singletons.
  private readonly log = inject(ActivityLog);
  private readonly _count = signal(0);

  readonly count = this._count.asReadonly();

  increment(): void {
    this._count.update((n) => n + 1);
    this.log.add('di', `ClickCounter (element injector): count = ${this._count()}`);
  }
}
