import { FeatureCategory, FeatureSort } from '../../../core/http/api-models';

/** The categories offered in the filter (FeatureCategory itself is only a type). */
export const FEATURE_CATEGORIES = [
  'Components',
  'Reactivity',
  'Templates',
  'Routing',
  'HTTP',
  'Forms',
  'DI',
  'Rendering',
  'Tooling',
  'Testing',
] as const satisfies readonly FeatureCategory[];

/*
 * Input transforms for query-param inputs. withComponentInputBinding() sets an input to
 * `undefined` when its query param is absent, and anything can be typed into a URL, so each
 * transform turns the raw string into a valid value (or a default).
 */

export function toSearchText(value: string | undefined): string {
  return value?.trim() ?? '';
}

export function toFeatureCategory(value: string | undefined): FeatureCategory | undefined {
  const wanted = value?.toLowerCase();
  return FEATURE_CATEGORIES.find((category) => category.toLowerCase() === wanted);
}

export function toFeatureSort(value: string | undefined): FeatureSort {
  return value === 'version' ? 'version' : 'name';
}
