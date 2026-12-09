import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Callout } from '../../../shared/ui/callout';
import { uniqueId } from '../../../shared/utils/unique-id';
import { RichText } from '../../../shared/ui/rich-text';
import { ARCHITECTURE_TOPICS, ArchitectureTopicId } from './architecture-topics';

/**
 * Interactive architecture map: a set of toggle buttons (`aria-pressed`) that select which topic
 * the detail panel below shows. Exactly one topic is selected at a time.
 *
 * State is one signal (the selected id); the panel content is a `computed()` of it.
 * In older Angular this was a structural-directive loop over a plain field; now it is native `@for`
 * over a signal. The `[class.x]` bindings are not new (older Angular had them too); they are simply
 * preferred over the class-map directive.
 */
@Component({
  selector: 'app-architecture-map',
  imports: [RouterLink, Callout, RichText],
  template: `
    <p [id]="labelId" class="text-sm font-medium text-slate-700">
      Choose a building block (numbered in the order they come into play):
    </p>
    <ol [attr.aria-labelledby]="labelId" class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      @for (topic of topics; track topic.id; let i = $index) {
        <!-- @let declares a read-only template variable, re-evaluated on every render. -->
        @let isSelected = topic.id === selectedId();
        <li>
          <button
            type="button"
            class="flex h-full w-full cursor-pointer flex-col items-start gap-1 rounded-xl border-2 p-3 text-left transition-colors hover:bg-violet-50"
            [class.border-violet-700]="isSelected"
            [class.bg-violet-50]="isSelected"
            [class.border-slate-300]="!isSelected"
            [class.bg-white]="!isSelected"
            [attr.aria-pressed]="isSelected"
            [attr.aria-controls]="panelId"
            (click)="selectedId.set(topic.id)"
          >
            <span class="flex w-full items-center justify-between gap-2" aria-hidden="true">
              <span
                class="grid size-6 place-items-center rounded-full bg-violet-700 font-mono text-xs font-semibold text-white"
                >{{ i + 1 }}</span
              >
              @if (isSelected) {
                <span class="text-xs font-semibold text-violet-800">✓ Selected</span>
              }
            </span>
            <span class="font-semibold text-slate-900">{{ topic.title }}</span>
            <span class="text-sm text-slate-600">{{ topic.tagline }}</span>
          </button>
        </li>
      }
    </ol>

    <div [id]="panelId" class="panel mt-6">
      <h3 class="text-xl font-semibold text-slate-900">{{ selected().title }}</h3>
      <p class="mt-2 leading-relaxed text-slate-700"><app-rich-text [text]="selected().summary" /></p>

      <div class="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="min-w-0 space-y-5">
          <div>
            <h4 class="font-semibold text-slate-900">How it connects</h4>
            <ul class="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
              <!-- Plain strings with no id: track by position, so switching topics updates the rows in place. -->
              @for (connection of selected().connections; track $index) {
                <li><app-rich-text [text]="connection" /></li>
              }
            </ul>
          </div>
          <app-callout kind="legacy">
            <p><app-rich-text [text]="selected().then" /></p>
          </app-callout>
        </div>

        <div class="min-w-0 space-y-5">
          <div>
            <h4 class="font-semibold text-slate-900">Key files in this project</h4>
            <ul class="mt-2 space-y-2 text-sm">
              @for (file of selected().files; track file.path) {
                <li>
                  <code class="code-inline break-all">{{ file.path }}</code>
                  <span class="mt-0.5 block text-slate-700"><app-rich-text [text]="file.role" /></span>
                </li>
              }
            </ul>
          </div>
          <div>
            <h4 class="font-semibold text-slate-900">See it in action</h4>
            <ul class="mt-2 space-y-1.5 text-sm">
              @for (link of selected().links; track link.label) {
                <li>
                  @if (link.fragment; as fragment) {
                    <a class="link" routerLink="/" [fragment]="fragment">{{ link.label }}</a>
                  } @else {
                    <a class="link" [routerLink]="link.path">{{ link.label }}</a>
                  }
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class ArchitectureMap {
  protected readonly topics = ARCHITECTURE_TOPICS;
  protected readonly selectedId = signal<ArchitectureTopicId>('bootstrapping');

  /** Derived state: recomputed only when `selectedId` changes. */
  protected readonly selected = computed(
    () => this.topics.find((topic) => topic.id === this.selectedId()) ?? this.topics[0],
  );

  protected readonly labelId = uniqueId('architecture-label');
  protected readonly panelId = uniqueId('architecture-panel');
}
