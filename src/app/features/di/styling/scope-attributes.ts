/** The attributes Angular's emulated encapsulation adds to a component's DOM. */
export interface ScopeAttributes {
  /** On the component's host element, e.g. `_nghost-ng-c1234567890`. Targeted by `:host` rules. */
  readonly hostAttribute: string | null;
  /** On every element of the component's own template, e.g. `_ngcontent-ng-c1234567890`. */
  readonly contentAttribute: string | null;
}

/**
 * Reads the generated attributes from a rendered component. It inspects the live DOM, so call it
 * from an event handler once the component has rendered, never while Angular is rendering it.
 *
 * The id inside the names (`ng-c1234567890`) is a hash of the component's definition, so it is the
 * same on the server and in the browser and changes only when the component itself changes.
 *
 * Note that the host element also carries the PARENT's `_ngcontent-*` attribute (it is an element
 * of the parent's template), so the content attribute is read from the first child instead.
 */
export function readScopeAttributes(host: HTMLElement): ScopeAttributes {
  const firstChild = host.firstElementChild;
  return {
    hostAttribute: host.getAttributeNames().find((name) => name.startsWith('_nghost-')) ?? null,
    contentAttribute:
      firstChild?.getAttributeNames().find((name) => name.startsWith('_ngcontent-')) ?? null,
  };
}
