import { Component, computed, input } from '@angular/core';

export interface TextSegment {
  readonly text: string;
  readonly code: boolean;
}

/**
 * Splits a string on backticks, Markdown style: 'Call `inject()` here' becomes
 * [{ text: 'Call ', code: false }, { text: 'inject()', code: true }, { text: ' here', code: false }].
 */
export function splitInlineCode(text: string): readonly TextSegment[] {
  return text
    .split('`')
    .map((part, index) => ({ text: part, code: index % 2 === 1 }))
    .filter((segment) => segment.text !== '');
}

/**
 * Renders a data string in which `backticks` mark inline code. Used by the overview's typed data
 * files and by the routing lab's fake API summaries.
 *
 * This lets data format API names as code without `[innerHTML]`. Interpolation always escapes
 * text, so nothing in the data can inject HTML. Each interpolation sits directly inside its tag,
 * and the compiler drops the whitespace-only text nodes between the blocks and the tags
 * (preserveWhitespaces is off by default), so no stray spaces appear around the code segments.
 *
 * Keep one component per selector: two classes with the same selector and template get the same
 * generated component ID, which dev mode reports as NG0912.
 */
@Component({
  selector: 'app-rich-text',
  template: `
    @for (segment of segments(); track $index) {
      @if (segment.code) {
        <code class="code-inline">{{ segment.text }}</code>
      } @else {
        <ng-container>{{ segment.text }}</ng-container>
      }
    }
  `,
})
export class RichText {
  readonly text = input.required<string>();

  protected readonly segments = computed(() => splitInlineCode(this.text()));
}
