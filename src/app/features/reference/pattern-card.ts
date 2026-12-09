import { Component, computed, input } from '@angular/core';
import { CodeBlock } from '../../shared/ui/code-block';
import { ThenNow } from '../../shared/ui/then-now';
import { PatternFacts } from './pattern-facts';
import { TestingPattern } from './testing-guide.data';

/**
 * One entry of the testing guide's pattern catalogue. Patterns that replaced an older Angular
 * technique are shown as a Then → Now comparison; the others as a single code sample.
 * Both variants render an <h3>, under the catalogue's <h2>.
 */
@Component({
  selector: 'app-pattern-card',
  imports: [CodeBlock, ThenNow, PatternFacts],
  template: `
    @if (pattern().before; as before) {
      <app-then-now
        [heading]="pattern().title"
        [thenCode]="before.code"
        [nowCode]="pattern().code"
        [thenCaption]="before.caption"
        [nowCaption]="specFileName()"
        thenLabel="Older Angular, Jasmine"
        nowLabel="Angular 22, Vitest"
      >
        <p>{{ pattern().summary }}</p>
        <app-pattern-facts class="mt-3" [pattern]="pattern()" />
      </app-then-now>
    } @else {
      <div class="panel">
        <h3 class="text-lg font-semibold text-slate-900">{{ pattern().title }}</h3>
        <p class="mt-2 leading-relaxed text-slate-700">{{ pattern().summary }}</p>
        <app-pattern-facts class="mt-3" [pattern]="pattern()" />
        <app-code-block class="mt-5" [code]="pattern().code" [caption]="specFileName()" />
      </div>
    }
  `,
  // The id makes each pattern linkable (/testing#pattern-guard). tabindex="-1" lets the router's
  // anchor scrolling move focus here after scrolling, as it does for DemoSection.
  host: {
    class: 'block',
    '[id]': "'pattern-' + pattern().id",
    tabindex: '-1',
  },
})
export class PatternCard {
  readonly pattern = input.required<TestingPattern>();

  /** The caption shows just the file name; the full path is listed under "Spec". */
  protected readonly specFileName = computed(() => this.pattern().specPath.split('/').pop() ?? '');
}
