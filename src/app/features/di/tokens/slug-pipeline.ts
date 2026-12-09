import { Component, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { uniqueId } from '../../../shared/utils/unique-id';
import {
  hyphenatePlugin,
  lowercasePlugin,
  provideTextPlugin,
  stripAccentsPlugin,
  TEXT_PLUGINS,
  trimPlugin,
} from './text-plugins';

interface PluginStep {
  readonly name: string;
  readonly description: string;
  readonly output: string;
}

@Component({
  selector: 'app-slug-pipeline',
  imports: [FormField],
  providers: [
    provideTextPlugin(trimPlugin),
    provideTextPlugin(stripAccentsPlugin),
    provideTextPlugin(lowercasePlugin),
    provideTextPlugin(hyphenatePlugin),
  ],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: plugins collected with multi: true</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        This component registers four providers for the same token.
        <code class="code-inline">inject(TEXT_PLUGINS)</code> returned an array of
        {{ plugins.length }} plugins, which run in order to turn a title into a URL slug.
      </p>

      <div class="mt-4 max-w-xl">
        <label class="field-label" [for]="inputId">Article title</label>
        <input class="field-input mt-1" type="text" [id]="inputId" [formField]="titleForm.title" />
      </div>

      <ol class="mt-4 space-y-2 text-sm">
        @for (step of steps(); track step.name; let i = $index) {
          <li class="rounded-lg border border-slate-300 bg-slate-50 p-3">
            <p class="text-slate-700">
              <span class="font-semibold text-slate-900">{{ i + 1 }}. {{ step.name }}</span>
              {{ step.description }}
            </p>
            <p class="mt-1 font-mono break-all whitespace-pre-wrap text-slate-900">"{{ step.output }}"</p>
          </li>
        }
      </ol>
      <p class="mt-3 text-sm text-slate-800">
        Slug: <strong class="font-mono break-all">{{ slug() || '(empty)' }}</strong>
      </p>
    </div>
  `,
  host: { class: 'block' },
})
export class SlugPipeline {
  /** All four multi providers above, as one readonly array. */
  protected readonly plugins = inject(TEXT_PLUGINS);

  private readonly model = signal({ title: '  Héllo, Angular 22: Dependency Injection!  ' });
  protected readonly titleForm = form(this.model);
  protected readonly inputId = uniqueId('slug-title');

  /** Each plugin's output, recomputed whenever the title changes. */
  protected readonly steps = computed<readonly PluginStep[]>(() => {
    let text = this.model().title;
    return this.plugins.map((plugin) => {
      text = plugin.transform(text);
      return { name: plugin.name, description: plugin.description, output: text };
    });
  });

  protected readonly slug = computed(() => this.steps().at(-1)?.output ?? '');
}
