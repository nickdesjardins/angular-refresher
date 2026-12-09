import { Component, inject, Injector, runInInjectionContext, signal } from '@angular/core';
import { CaughtError, describeError } from './caught-error';
import { Counter, injectCounter, RootCounter } from './counters';

type Attempt =
  | { readonly kind: 'idle' }
  | { readonly kind: 'error'; readonly n: number; readonly call: string; readonly error: CaughtError }
  | { readonly kind: 'success'; readonly n: number; readonly call: string; readonly counter: Counter };

/**
 * Calls inject() from a click handler on purpose, catches the NG0203 error and shows it, then shows
 * the fix: runInInjectionContext() with an Injector captured during construction.
 */
@Component({
  selector: 'app-injection-context-lab',
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: break the injection context (safely)</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        A click handler runs long after the component was constructed, so it is outside every
        injection context. Each button calls <code class="code-inline">inject()</code> a different way.
        Errors are caught and printed here instead of crashing the page.
      </p>

      <div class="mt-4 flex flex-wrap gap-2">
        <button type="button" class="btn btn-secondary" (click)="injectInHandler()">
          inject(RootCounter) in a click handler
        </button>
        <button type="button" class="btn btn-secondary" (click)="helperInHandler()">
          injectCounter() in a click handler
        </button>
        <button type="button" class="btn btn-primary" (click)="helperInContext()">
          Same helper inside runInInjectionContext()
        </button>
      </div>

      <div class="mt-4" role="status">
        @let result = attempt();
        @if (result.kind === 'error') {
          <div class="rounded-lg border border-rose-300 bg-rose-50 p-4">
            <p class="font-semibold text-rose-900">
              Attempt {{ result.n }}: <code>{{ result.call }}</code> threw
              {{ result.error.code ?? 'an error' }}
            </p>
            <pre
              class="mt-2 font-mono text-xs leading-relaxed whitespace-pre-wrap text-rose-900"
            >{{ result.error.message }}</pre>
            @if (result.error.messageStripped) {
              <p class="mt-2 text-sm text-slate-800">
                This is a production build, so Angular stripped the message and kept only the code.
                In development the message names the token (or the helper passed to
                <code>assertInInjectionContext()</code>) and explains that it must be called from an
                injection context: a constructor, a factory function, a field initializer, or a
                function used with <code>runInInjectionContext</code>.
              </p>
            }
          </div>
        } @else if (result.kind === 'success') {
          <div class="rounded-lg border border-emerald-300 bg-emerald-50 p-4">
            <p class="font-semibold text-emerald-900">Attempt {{ result.n }}: no error.</p>
            <p class="mt-1 text-sm text-slate-800">
              <code>{{ result.call }}</code> returned
              <strong>{{ result.counter.kind }} #{{ result.counter.id }}</strong> (count
              {{ result.counter.count() }}). This lab sits outside every counter panel, so the helper
              fell back to the app-wide instance that every component on this page shares.
            </p>
          </div>
        } @else {
          <p class="text-sm text-slate-600">No attempt yet.</p>
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class InjectionContextLab {
  /** Captured during construction (an injection context) so the handlers can use it later. */
  private readonly injector = inject(Injector);
  private attempts = 0;
  protected readonly attempt = signal<Attempt>({ kind: 'idle' });

  /** No injection context here: Angular throws NG0203 naming the token. */
  protected injectInHandler(): void {
    this.tryCall('inject(RootCounter)', () => inject(RootCounter));
  }

  /** Same mistake through an inject helper: assertInInjectionContext() names the helper instead. */
  protected helperInHandler(): void {
    this.tryCall('injectCounter()', () => injectCounter());
  }

  /** The fix: make the captured injector the current one while the callback runs. */
  protected helperInContext(): void {
    this.tryCall('runInInjectionContext(this.injector, injectCounter)', () =>
      runInInjectionContext(this.injector, injectCounter),
    );
  }

  private tryCall(call: string, fn: () => Counter): void {
    const n = ++this.attempts;
    try {
      this.attempt.set({ kind: 'success', n, call, counter: fn() });
    } catch (error) {
      this.attempt.set({ kind: 'error', n, call, error: describeError(error) });
    }
  }
}
