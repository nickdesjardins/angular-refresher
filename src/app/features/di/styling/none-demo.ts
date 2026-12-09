import { Component, signal, ViewEncapsulation } from '@angular/core';

/**
 * ViewEncapsulation.None: the selector below is NOT rewritten. Angular adds the stylesheet to the
 * document <head> while at least one NoneDemo exists, and from there it matches any element on
 * the page with this class. The long feature prefix is the only thing that keeps it from
 * accidentally styling something else.
 */
@Component({
  selector: 'app-none-demo',
  encapsulation: ViewEncapsulation.None,
  template: `<p class="di-none-demo__badge">NoneDemo: styled by my own global rule</p>`,
  styles: `
    .di-none-demo__badge {
      display: inline-block;
      border: 2px solid #a16207;
      border-radius: 9999px;
      background: #fefce8;
      padding: 0.25rem 0.875rem;
      font-size: 0.875rem;
      font-weight: 600;
      color: #713f12;
    }
  `,
})
export class NoneDemo {}

/** An ordinary emulated component that never imports NoneDemo, yet gets its styles. */
@Component({
  selector: 'app-none-leak-target',
  template: `<p class="di-none-demo__badge">Another component: I only reuse the class name</p>`,
})
export class NoneLeakTarget {}

@Component({
  selector: 'app-none-demo-panel',
  imports: [NoneDemo, NoneLeakTarget],
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: styles that escape their component</h3>
      <p class="mt-1 text-sm leading-relaxed text-slate-700">
        NoneDemo uses <code class="code-inline">ViewEncapsulation.None</code>. Its rule styles its own
        badge and also the badge of a completely separate component that merely uses the same
        class. Destroy NoneDemo and Angular removes its stylesheet from the page, so the other
        badge loses its styling too.
      </p>

      <button
        type="button"
        class="btn mt-4"
        [class.btn-primary]="mounted()"
        [class.btn-secondary]="!mounted()"
        [attr.aria-pressed]="mounted()"
        (click)="toggle()"
      >
        Keep NoneDemo on the page
      </button>
      <p class="mt-2 text-sm text-slate-700" role="status">{{ status() }}</p>

      <div class="mt-4 flex min-h-10 flex-wrap items-start gap-3">
        @if (mounted()) {
          <app-none-demo />
        }
        <app-none-leak-target />
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class NoneDemoPanel {
  protected readonly mounted = signal(true);
  protected readonly status = signal(
    'NoneDemo is on the page, so its global rule is in the document head and styles both badges.',
  );

  protected toggle(): void {
    this.mounted.update((value) => !value);
    this.status.set(
      this.mounted()
        ? 'NoneDemo was created again: Angular re-added its stylesheet and both badges are styled.'
        : 'NoneDemo was destroyed: Angular removed its stylesheet, so the other badge is plain text now.',
    );
  }
}
