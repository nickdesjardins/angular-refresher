/**
 * Types shared by the in-memory fake API (fake-api.ts) and the labs that call it.
 *
 * Endpoints (all served by `fakeBackendInterceptor`, no real network involved):
 *
 *   GET  /api/features?q=&category=&sort=name|version   → AngularFeature[]
 *   GET  /api/features/:id                              → AngularFeature            (404 if unknown)
 *   GET  /api/glossary?q=                               → GlossaryEntry[] (max 20)  (q=boom → 500)
 *   GET  /api/usernames/:name                           → UsernameAvailability
 *   POST /api/registrations   body: { username, ... }   → RegistrationResponse      (409 if taken,
 *                                                         or if the username ends in "-race")
 *   GET  /api/admin/stats     needs Authorization       → AdminStats                (401 / 403)
 *   GET  /api/echo?value=&delay=                        → EchoResponse (waits `delay` ms, max 5000)
 *
 * Error responses use the `ApiError` body shape.
 */

export type FeatureCategory =
  | 'Components'
  | 'Reactivity'
  | 'Templates'
  | 'Routing'
  | 'HTTP'
  | 'Forms'
  | 'DI'
  | 'Rendering'
  | 'Tooling'
  | 'Testing';

export interface AngularFeature {
  /** URL-friendly id, e.g. `signal-inputs`. */
  readonly id: string;
  readonly name: string;
  readonly category: FeatureCategory;
  /** Major version in which the API first shipped (possibly as experimental/developer preview). */
  readonly introduced: number;
  /** Major version in which it became stable, or `null` if not stable yet. */
  readonly stable: number | null;
  readonly summary: string;
  /** The older Angular pattern it replaces. */
  readonly replaces: string;
}

export type FeatureSort = 'name' | 'version';

export type GlossaryKind =
  | 'function'
  | 'decorator'
  | 'directive'
  | 'class'
  | 'type'
  | 'block'
  | 'operator';

export interface GlossaryEntry {
  readonly id: string;
  readonly name: string;
  readonly kind: GlossaryKind;
  /** npm entry point, e.g. `@angular/core/rxjs-interop`, or `template syntax`. */
  readonly pkg: string;
  readonly summary: string;
}

export interface UsernameAvailability {
  readonly username: string;
  readonly available: boolean;
}

export interface RegistrationResponse {
  readonly id: string;
  readonly username: string;
}

export interface AdminStats {
  readonly totalFeatures: number;
  readonly byCategory: Readonly<Record<string, number>>;
  readonly newestVersion: number;
  readonly generatedFor: string;
}

export interface EchoResponse {
  readonly value: string;
  readonly delayMs: number;
}

/** Body of every 4xx/5xx response from the fake API. */
export interface ApiError {
  readonly message: string;
  /** Present when the error concerns one input field (e.g. `username`). */
  readonly field?: string;
}
