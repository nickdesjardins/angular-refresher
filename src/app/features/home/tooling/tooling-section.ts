import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import { uniqueId } from '../../../shared/utils/unique-id';
import { HOME_SECTIONS } from '../home-sections';
import { TIMER_PROBE_SPEC, TOOLING_NOW, TOOLING_THEN } from '../home.snippets';

interface CliCommand {
  readonly command: string;
  readonly what: string;
}

const COMMANDS: readonly CliCommand[] = [
  { command: 'ng serve', what: 'Dev server built on Vite: rebuilds on save, with hot module replacement for styles and templates.' },
  { command: 'ng build', what: 'Production build (the default configuration): browser and server bundles plus the prerendered pages, in dist/.' },
  { command: 'ng test', what: 'Runs every *.spec.ts with Vitest; in a terminal it stays in watch mode and re-runs on save.' },
  { command: 'ng test --watch=false', what: 'A single run, as in CI.' },
  { command: 'ng test --include src/app/features/home', what: 'Only the specs in one folder (globs and single files work too).' },
];

/** Section 6: the CLI, the builders, and how this page's own specs are written. */
@Component({
  selector: 'app-tooling-section',
  imports: [CodeBlock, DemoSection, RouterLink, ThenNow],
  template: `
    <app-demo-section [heading]="section.title" [summary]="section.summary" [sectionId]="section.id">
      <div class="min-w-0 space-y-3">
        <h3 class="text-lg font-semibold text-slate-900">Commands you will use</h3>
        <div
          role="region"
          tabindex="0"
          [attr.aria-labelledby]="captionId"
          class="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <table class="w-full min-w-xl text-left text-sm">
            <caption [id]="captionId" class="px-4 pt-3 pb-2 text-left text-slate-700">
              Angular CLI commands, run from the project root
            </caption>
            <thead class="border-y border-slate-200 bg-slate-50 text-slate-800">
              <tr>
                <th scope="col" class="px-4 py-2 font-semibold">Command</th>
                <th scope="col" class="px-4 py-2 font-semibold">What it does</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (row of commands; track row.command) {
                <tr>
                  <th scope="row" class="px-4 py-2 align-top font-normal whitespace-nowrap">
                    <code class="code-inline">{{ row.command }}</code>
                  </th>
                  <td class="px-4 py-2 align-top text-slate-700">{{ row.what }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="space-y-3">
        <h3 class="text-lg font-semibold text-slate-900">Testing a zoneless component</h3>
        <p class="leading-relaxed text-slate-700">
          The specs run in Node with jsdom, through the <code class="code-inline">&#64;angular/build:unit-test</code>
          builder. Vitest's <code class="code-inline">describe</code>, <code class="code-inline">it</code>,
          <code class="code-inline">expect</code> and <code class="code-inline">vi</code> are globals, TestBed is
          zoneless, and <code class="code-inline">fakeAsync()</code> is unavailable because zone.js is not
          installed. Here is the actual spec that proves the timer cards above. Note the one gotcha: the zoneless
          scheduler itself uses <code class="code-inline">setTimeout</code>, so the fixture renders with real
          timers before fake timers are switched on.
        </p>
        <app-code-block [code]="spec" caption="reactivity/timer-probe.spec.ts (excerpt)" />
        <p class="leading-relaxed text-slate-700">
          More patterns (services, inputs and outputs, HTTP, guards, the router, &#64;defer) are in the
          <a class="link" routerLink="/testing">Testing guide</a>.
        </p>
      </div>

      <app-then-now
        heading="Project tooling: .angular-cli.json + webpack + Karma → angular.json + esbuild + Vitest"
        [thenCode]="tooling.then"
        [nowCode]="tooling.now"
        thenCaption=".angular-cli.json + commands"
        nowCaption="angular.json + commands"
        language="config"
      >
        <p>
          The CLI is still the front door, but everything behind it changed: builders configured in
          <code class="code-inline">angular.json</code>, esbuild instead of webpack, a Vite-based dev server,
          Vitest instead of Karma + Jasmine, and production as the default build configuration (the
          <code class="code-inline">--prod</code> flag is gone). Protractor was removed; pick any end-to-end tool
          you like.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
  host: { class: 'block' },
})
export class ToolingSection {
  protected readonly section = HOME_SECTIONS.tooling;
  protected readonly commands = COMMANDS;
  protected readonly spec = TIMER_PROBE_SPEC;
  protected readonly tooling = { then: TOOLING_THEN, now: TOOLING_NOW };
  protected readonly captionId = uniqueId('commands-caption');
}
