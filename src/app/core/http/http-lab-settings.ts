import { Service, signal } from '@angular/core';

/**
 * - `off`: requests succeed normally.
 * - `once`: the next API request fails with 503, then the mode switches back to `off`
 *   (a GET will usually recover thanks to `retryInterceptor`).
 * - `always`: every API request fails with 503 (retries are exhausted, so the error reaches the UI).
 */
export type FailureMode = 'off' | 'once' | 'always';

export const DEFAULT_LATENCY_MS = 600;

/**
 * Knobs for the fake backend, exposed as signals so the Routing & HTTP lab can bind controls to
 * them and every lab sees the same settings.
 */
@Service()
export class HttpLabSettings {
  /** Simulated server latency applied to every fake API call (ms). */
  readonly latencyMs = signal(DEFAULT_LATENCY_MS);
  readonly failureMode = signal<FailureMode>('off');

  /**
   * Called by the fake backend once per request attempt. Returns true when this attempt should
   * fail, and switches `once` back to `off` after it has been used.
   */
  consumeFailure(): boolean {
    const mode = this.failureMode();
    if (mode === 'once') {
      this.failureMode.set('off');
      return true;
    }
    return mode === 'always';
  }

  reset(): void {
    this.latencyMs.set(DEFAULT_LATENCY_MS);
    this.failureMode.set('off');
  }
}
