/** A caught error, reduced to what the demos display. */
export interface CaughtError {
  /** Angular's error code, e.g. `NG0203`, when the message contains one. */
  readonly code: string | null;
  readonly message: string;
  /**
   * True when the message is nothing but the code. Production builds strip Angular's error texts
   * (they are wrapped in `ngDevMode` checks) to keep bundles small; the code and its page at
   * https://angular.dev/errors/<code> are all you get.
   */
  readonly messageStripped: boolean;
}

/** Narrows an unknown `catch` value into something printable. */
export function describeError(error: unknown): CaughtError {
  const message = error instanceof Error ? error.message : String(error);
  const code = /NG0\d+/.exec(message)?.[0] ?? null;
  return { code, message, messageStripped: code !== null && message.trim() === code };
}
