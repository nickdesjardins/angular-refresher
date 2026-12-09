import {
  Component,
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  inject,
  provideEnvironmentInitializer,
  Service,
  signal,
} from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { InstanceTracker, RootCounter } from '../injection/counters';

/** Exists only inside the feature injector below, like a service listed in a route's `providers`. */
@Service({ autoProvided: false })
export class FeatureSession {
  readonly id = inject(InstanceTracker).next('FeatureSession');
  private readonly log = inject(ActivityLog);

  constructor() {
    // Created by an environment injector, so DestroyRef is that injector: destroying it runs this.
    inject(DestroyRef).onDestroy(() =>
      this.log.add('di', `FeatureSession #${this.id} destroyed together with its injector`, 'warn'),
    );
  }
}

interface FeatureInjectorInfo {
  readonly name: string;
  readonly sessionId: number;
  readonly rootCounterId: number;
  readonly sharesRootCounter: boolean;
}

/**
 * Does by hand what the router does for a route with `providers: [...]`: creates a child
 * environment injector (running its environment initializers), resolves services from it, and
 * destroys it again.
 */
@Component({
  selector: 'app-environment-injector-demo',
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: create and destroy an environment injector</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        "Create" calls <code class="code-inline">createEnvironmentInjector()</code> with
        <code class="code-inline">FeatureSession</code> and a
        <code class="code-inline">provideEnvironmentInitializer()</code> callback, then asks the new
        injector for two services. "Destroy" tears it down. Follow along in the DI events log below.
      </p>

      <div class="mt-4 flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary" (click)="createInjector()">
          Create a feature injector
        </button>
        <button type="button" class="btn btn-secondary" (click)="destroyInjector()">
          Destroy it
        </button>
      </div>

      <div class="mt-4 text-sm" role="status">
        @if (active(); as info) {
          <dl class="grid grid-cols-1 gap-x-4 gap-y-1 rounded-lg border border-slate-300 bg-slate-50 p-3 sm:grid-cols-[auto_1fr]">
            <dt class="font-medium text-slate-700">Injector</dt>
            <dd class="font-mono text-slate-900">{{ info.name }}</dd>
            <dt class="font-medium text-slate-700">get(FeatureSession)</dt>
            <dd class="text-slate-900">
              <span class="font-mono">FeatureSession #{{ info.sessionId }}</span>, created by this injector
            </dd>
            <dt class="font-medium text-slate-700">get(RootCounter)</dt>
            <dd class="text-slate-900">
              <span class="font-mono">RootCounter #{{ info.rootCounterId }}</span>
              {{
                info.sharesRootCounter
                  ? 'from the parent: the same instance the rest of the page uses'
                  : 'a different instance'
              }}
            </dd>
          </dl>
        } @else {
          <p class="text-slate-700">{{ message() }}</p>
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class EnvironmentInjectorDemo {
  /** The environment injector this component lives in (the root one: /di has no route providers). */
  private readonly parent = inject(EnvironmentInjector);
  private readonly rootCounter = inject(RootCounter);
  private readonly log = inject(ActivityLog);

  private featureInjector: EnvironmentInjector | null = null;
  private created = 0;

  protected readonly active = signal<FeatureInjectorInfo | null>(null);
  protected readonly message = signal('No feature injector exists yet.');

  constructor() {
    // Never leak the child injector if this component is destroyed first.
    inject(DestroyRef).onDestroy(() => this.featureInjector?.destroy());
  }

  protected createInjector(): void {
    const existing = this.active();
    if (existing) {
      this.log.add('di', `${existing.name} already exists. Destroy it before creating another one.`);
      return;
    }
    const name = `Feature injector #${++this.created}`;
    const injector = createEnvironmentInjector(
      [
        FeatureSession,
        // Runs once, inside the new injector, while createEnvironmentInjector() builds it.
        provideEnvironmentInitializer(() =>
          inject(ActivityLog).add('di', `Environment initializer ran while creating ${name}`, 'success'),
        ),
      ],
      this.parent,
      name,
    );
    const session = injector.get(FeatureSession);
    const counter = injector.get(RootCounter);
    this.featureInjector = injector;
    this.active.set({
      name,
      sessionId: session.id,
      rootCounterId: counter.id,
      sharesRootCounter: counter === this.rootCounter,
    });
    this.log.add(
      'di',
      `${name}: get(FeatureSession) created #${session.id}; get(RootCounter) was answered by the parent`,
    );
  }

  protected destroyInjector(): void {
    const injector = this.featureInjector;
    const info = this.active();
    if (!injector || !info) {
      this.message.set('There is no feature injector to destroy. Create one first.');
      return;
    }
    this.featureInjector = null;
    this.active.set(null);
    injector.destroy();
    this.message.set(`${info.name} was destroyed, and FeatureSession #${info.sessionId} with it.`);
  }
}
