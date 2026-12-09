import { InjectionToken } from '@angular/core';

export interface FeatureFlags {
  readonly newCheckout: boolean;
  readonly betaBadges: boolean;
  /** Where this value came from, shown by the demo. */
  readonly source: string;
}

/**
 * An interface has no runtime value, so it cannot be a DI token by itself: an InjectionToken
 * stands in for it. The `factory` makes the token tree-shakable and self-providing (no NgModule or
 * app.config entry needed); `providedIn: 'root'` is the default when a factory is given and is
 * written out here only to be explicit.
 */
export const FEATURE_FLAGS = new InjectionToken<FeatureFlags>('FEATURE_FLAGS', {
  providedIn: 'root',
  factory: () => ({ newCheckout: false, betaBadges: false, source: 'the root factory (app default)' }),
});

/** The override BetaArea registers with `useValue` for its own subtree. */
export const BETA_FLAGS: FeatureFlags = {
  newCheckout: true,
  betaBadges: true,
  source: 'useValue in BetaArea providers',
};
