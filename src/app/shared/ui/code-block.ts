import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { dedent } from '../utils/dedent';

type CopyStatus = 'idle' | 'copied' | 'failed';

/**
 * Renders a code sample with a caption and a "Copy" button.
 *
 * Why a string input instead of writing code inside the HTML template?
 * Angular templates treat `@`, `{` and `}` as syntax (control-flow blocks, interpolation, ICU
 * messages). Keeping samples as TypeScript strings (see the `*.snippets.ts` files) avoids escaping
 * and keeps the samples greppable. The `dedent` input transform strips the indentation of the
 * template literal so samples can be indented naturally in source.
 *
 * Usage:
 *   <app-code-block caption="app.config.ts" language="ts" [code]="snippets.appConfig" />
 */
@Component({
  selector: 'app-code-block',
  template: `
    <figure class="relative overflow-hidden rounded-xl border border-slate-800 bg-slate-950 shadow-sm">
      <figcaption
        class="flex min-h-10 items-center gap-2 border-b border-slate-800 bg-slate-900 py-2 pr-24 pl-4 text-xs"
      >
        <span class="font-medium text-slate-100">{{ caption() }}</span>
        <span class="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[0.7rem] text-slate-300 uppercase">
          {{ language() }}
        </span>
      </figcaption>
      <button
        type="button"
        class="absolute top-1.5 right-2 cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-800 focus-visible:outline-violet-300"
        (click)="copy()"
      >
        {{ buttonText() }}<span class="sr-only"> code: {{ caption() }}</span>
      </button>
      <pre
        tabindex="0"
        class="overflow-x-auto p-4 text-[0.8125rem] leading-relaxed text-slate-100 focus-visible:-outline-offset-4 focus-visible:outline-violet-300"
      ><code>{{ code() }}</code></pre>
    </figure>
    <span class="sr-only" aria-live="polite">{{ announcement() }}</span>
  `,
  host: { class: 'block' },
})
export class CodeBlock {
  /** The code to show. Leading indentation common to all lines is removed. */
  readonly code = input.required<string, string>({ transform: dedent });
  /** Short label, typically a file name such as `app.config.ts`. */
  readonly caption = input('Example');
  /** Language badge text, e.g. `ts`, `html`, `css`, `bash`. */
  readonly language = input('ts');

  private readonly status = signal<CopyStatus>('idle');
  protected readonly buttonText = computed(() => {
    switch (this.status()) {
      case 'copied':
        return 'Copied!';
      case 'failed':
        return 'Copy failed';
      default:
        return 'Copy';
    }
  });
  protected readonly announcement = computed(() => {
    switch (this.status()) {
      case 'copied':
        return 'Code copied to the clipboard.';
      case 'failed':
        return 'Could not copy. Select the code and copy it manually.';
      default:
        return '';
    }
  });

  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
  }

  /** Runs only in the browser (it is a click handler), so using `navigator` here is SSR-safe. */
  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.code());
      this.status.set('copied');
    } catch {
      this.status.set('failed');
    }
    clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.status.set('idle'), 2000);
  }
}
