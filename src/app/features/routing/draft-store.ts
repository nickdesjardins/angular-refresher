import { Service, signal } from '@angular/core';

export interface Draft {
  readonly title: string;
  readonly body: string;
}

export const INITIAL_DRAFT: Draft = {
  title: 'Notes on functional guards',
  body: 'Guards are plain functions now. They call inject() and return true, false, a UrlTree or a RedirectCommand.',
};

let storesCreated = 0;

/**
 * The draft editor's saved document, scoped to the lab's routes.
 *
 * `@Service({ autoProvided: false })` means "not available app-wide": ROUTING_LAB_ROUTES lists it in
 * the lab route's `providers`, so only components, guards and resolvers under /routing can inject
 * it (anywhere else, inject(DraftStore) throws NG0201, 'No provider found').
 *
 * THEN: a lazy-loaded NgModule's `providers` gave the module its own child injector.
 * NOW: `providers` on a Route make the router create an EnvironmentInjector for that route and its
 * children, the first time the route is used. That injector is not tied to any component, so the
 * saved draft survives the editor being destroyed and re-created. It is not destroyed when you
 * leave /routing either: app.config.ts does not enable `withAutoCleanupInjectors()`.
 */
@Service({ autoProvided: false })
export class DraftStore {
  /** Which instance this is (it stays #1 for the whole session, unlike the editor component). */
  readonly instanceNumber = ++storesCreated;

  private readonly _saved = signal<Draft>(INITIAL_DRAFT);
  private readonly _saveCount = signal(0);

  readonly saved = this._saved.asReadonly();
  readonly saveCount = this._saveCount.asReadonly();

  save(draft: Draft): void {
    this._saved.set(draft);
    this._saveCount.update((count) => count + 1);
  }
}
