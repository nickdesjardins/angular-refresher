let counter = 0;

/**
 * Returns a document-unique id such as `section-heading-3`.
 *
 * Accessible components often need to wire one element to another by id (`aria-labelledby`,
 * `aria-describedby`, `aria-controls`, `<label for>`). Angular has no built-in id generator, so
 * components call this once per instance in a field initializer:
 *
 *   protected readonly hintId = uniqueId('email-hint');
 *
 * During SSR the server may produce different numbers than the browser; that is fine because the
 * ids are applied through property/attribute *bindings*, which hydration re-applies on the client.
 */
export function uniqueId(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}
