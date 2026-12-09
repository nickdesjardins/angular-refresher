import { Component, input } from '@angular/core';
import { TestingPattern } from './testing-guide.data';

/** The facts under a testing pattern: the APIs it uses, the file under test and its spec. */
@Component({
  selector: 'app-pattern-facts',
  template: `
    <dl class="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
      <dt class="font-medium text-slate-800">APIs</dt>
      <dd class="flex flex-wrap gap-1.5">
        @for (api of pattern().apis; track api) {
          <code class="code-inline">{{ api }}</code>
        }
      </dd>
      <dt class="font-medium text-slate-800">Code under test</dt>
      <dd><code class="code-inline wrap-anywhere">{{ pattern().subjectPath }}</code></dd>
      <dt class="font-medium text-slate-800">Spec</dt>
      <dd><code class="code-inline wrap-anywhere">{{ pattern().specPath }}</code></dd>
    </dl>
  `,
  host: { class: 'block' },
})
export class PatternFacts {
  readonly pattern = input.required<TestingPattern>();
}
