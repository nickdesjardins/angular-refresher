import { InjectionToken, Provider } from '@angular/core';

export interface TextPlugin {
  readonly name: string;
  readonly description: string;
  transform(text: string): string;
}

/**
 * A multi token: each `multi: true` provider ADDS one entry instead of replacing the previous one,
 * and `inject(TEXT_PLUGINS)` returns all of them as an array, in registration order.
 *
 * Note: multi providers do not merge across injector levels. A component that registers its own
 * TEXT_PLUGINS sees only the plugins registered on its own element, not its parents' as well.
 */
export const TEXT_PLUGINS = new InjectionToken<readonly TextPlugin[]>('TEXT_PLUGINS');

/** A small "provide function", the same shape as provideRouter() or provideHttpClient(). */
export function provideTextPlugin(plugin: TextPlugin): Provider {
  return { provide: TEXT_PLUGINS, useValue: plugin, multi: true };
}

export const trimPlugin: TextPlugin = {
  name: 'trim',
  description: 'removes leading and trailing spaces',
  transform: (text) => text.trim(),
};

export const stripAccentsPlugin: TextPlugin = {
  name: 'stripAccents',
  description: 'turns é into e, ü into u, and so on',
  // NFD splits "é" into "e" + a combining accent (U+0300 to U+036F), which the regex then drops.
  transform: (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
};

export const lowercasePlugin: TextPlugin = {
  name: 'lowercase',
  description: 'lowercases everything',
  transform: (text) => text.toLowerCase(),
};

export const hyphenatePlugin: TextPlugin = {
  name: 'hyphenate',
  description: 'joins words with single hyphens and drops other characters',
  transform: (text) =>
    text
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-+|-+$/g, ''),
};
