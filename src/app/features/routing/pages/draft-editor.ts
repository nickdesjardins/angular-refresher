import {
  afterNextRender,
  Component,
  computed,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { uniqueId } from '../../../shared/utils/unique-id';
import { Draft, DraftStore } from '../draft-store';
import { LeaveConfirmation } from '../guards/unsaved-changes-guard';

interface LeavePrompt {
  readonly targetUrl: string;
  readonly resolve: (leave: boolean) => void;
}

let editorsCreated = 0;

function sameDraft(a: Draft, b: Draft): boolean {
  return a.title === b.title && a.body === b.body;
}

/** True for an element inside the inline "Leave without saving?" prompt. */
function isInPrompt(element: Element | null): boolean {
  return element?.closest('[role="alertdialog"]') != null;
}

/**
 * /routing/editor, protected by `canDeactivate: [unsavedChangesGuard]`.
 *
 * With unsaved changes, the guard calls `confirmLeave()`, which shows an inline prompt and returns
 * a Promise that the "Stay" / "Leave anyway" buttons settle. The router waits for it (the
 * navigation stays pending), so no blocking `window.confirm()` is needed.
 *
 * Accessibility: the prompt is a non-modal `role="alertdialog"` named by its heading and described
 * by its message; focus moves to the safe choice ("Stay"), Escape also means "Stay", and focus
 * returns to where it was (for example the link that started the navigation).
 */
@Component({
  selector: 'app-draft-editor',
  imports: [FormField, FormRoot],
  host: {
    // The router guard covers in-app navigation only; reloading or closing the tab needs the
    // browser's own beforeunload prompt. THEN: @HostListener('window:beforeunload', ['$event']).
    '(window:beforeunload)': 'onBeforeUnload($event)',
  },
  template: `
    <div class="space-y-5">
      <div>
        <h3 data-route-focus tabindex="-1" class="text-xl font-semibold text-slate-900">Draft editor</h3>
        <p class="mt-1 text-sm leading-relaxed text-slate-700">
          Change the text, then click another lab link without saving:
          <code class="code-inline">unsavedChangesGuard</code> (canDeactivate) pauses the navigation and asks here.
        </p>
      </div>

      @if (prompt(); as pending) {
        <div
          role="alertdialog"
          class="rounded-lg border-2 border-amber-600 bg-amber-50 p-4"
          [attr.aria-labelledby]="ids.promptTitle"
          [attr.aria-describedby]="ids.promptText"
          (keydown.escape)="answer(false)"
        >
          <h4 class="font-semibold text-amber-950" [id]="ids.promptTitle">Leave without saving?</h4>
          <p class="mt-1 text-sm text-amber-950" [id]="ids.promptText">
            You have unsaved changes. The router is waiting for your answer before it goes to
            <code class="code-inline">{{ pending.targetUrl }}</code>.
          </p>
          <div class="mt-3 flex flex-wrap gap-2">
            <button #stayButton type="button" class="btn btn-primary" (click)="answer(false)">Stay on this page</button>
            <button type="button" class="btn btn-danger" (click)="answer(true)">Leave anyway (discard changes)</button>
          </div>
        </div>
      }

      <form class="space-y-4" [formRoot]="draftForm">
        <div>
          <label class="field-label" [for]="ids.title">Title</label>
          <input
            class="field-input mt-1"
            [id]="ids.title"
            [formField]="draftForm.title"
            [attr.aria-invalid]="titleError() ? 'true' : null"
            [attr.aria-describedby]="titleError() ? ids.titleError : null"
          />
          @if (titleError(); as message) {
            <p class="field-error" [id]="ids.titleError">{{ message }}</p>
          }
        </div>
        <div>
          <label class="field-label" [for]="ids.body">Body</label>
          <textarea class="field-input mt-1" rows="5" [id]="ids.body" [formField]="draftForm.body"></textarea>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <!-- aria-disabled, not disabled: after saving, the button keeps keyboard focus. -->
          <button
            type="submit"
            class="btn btn-primary aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
            [attr.aria-disabled]="hasUnsavedChanges() ? null : 'true'"
          >
            Save draft
          </button>
          <button
            type="button"
            class="btn btn-secondary aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
            [attr.aria-disabled]="hasUnsavedChanges() ? null : 'true'"
            (click)="discard()"
          >
            Discard changes
          </button>
          <p role="status" class="text-sm font-medium" [class]="hasUnsavedChanges() ? 'text-amber-900' : 'text-emerald-800'">
            {{ hasUnsavedChanges() ? 'Unsaved changes.' : 'All changes saved.' }}
          </p>
        </div>
      </form>

      <p class="text-sm text-slate-700">
        The saved draft lives in <code class="code-inline">DraftStore</code>, a service provided by the lab's route
        (instance #{{ store.instanceNumber }}, saved {{ store.saveCount() }}
        {{ store.saveCount() === 1 ? 'time' : 'times' }}). This editor component is instance #{{ instanceNumber }}:
        leave and come back, and the component is new while the store, and your saved draft, are not.
      </p>
    </div>
  `,
})
export class DraftEditor implements LeaveConfirmation {
  protected readonly store = inject(DraftStore);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);

  protected readonly instanceNumber = ++editorsCreated;
  protected readonly ids = {
    title: uniqueId('draft-title'),
    titleError: uniqueId('draft-title-error'),
    body: uniqueId('draft-body'),
    promptTitle: uniqueId('leave-title'),
    promptText: uniqueId('leave-text'),
  };

  /** The editable copy: starts from, and resets to, the store's saved draft whenever that changes. */
  private readonly draft = linkedSignal(() => this.store.saved());

  protected readonly draftForm = form(
    this.draft,
    (path) => {
      required(path.title, { message: 'Give the draft a title.' });
      maxLength(path.title, 80, { message: 'Keep the title under 80 characters.' });
    },
    {
      submission: {
        action: async (field) => {
          // Enter still submits while "Save draft" is aria-disabled, so check there is something to save.
          if (this.hasUnsavedChanges()) {
            this.store.save(field().value());
          }
          return undefined;
        },
        // Focus the invalid title once its error is rendered, so screen readers announce it.
        onInvalid: (field) =>
          afterNextRender(() => field.title().focusBoundControl(), { injector: this.injector }),
      },
    },
  );

  /** A computed signal is callable, so it satisfies LeaveConfirmation.hasUnsavedChanges(). */
  readonly hasUnsavedChanges = computed(() => !sameDraft(this.draft(), this.store.saved()));

  protected readonly titleError = computed(() => {
    const field = this.draftForm.title();
    return field.touched() ? (field.errors()[0]?.message ?? null) : null;
  });

  protected readonly prompt = signal<LeavePrompt | null>(null);
  private readonly stayButton = viewChild<ElementRef<HTMLButtonElement>>('stayButton');
  private returnFocusTo: HTMLElement | null = null;

  constructor() {
    // A newer navigation cancels the one waiting here. If it never reaches this guard (a click on
    // this page's own link is skipped as "same URL"), the router ends up idle with the prompt still
    // open, and nobody is waiting for the answer any more: close it. An effect fits: it reacts to a
    // signal (the router's current navigation) with a side effect, rather than deriving state.
    effect(() => {
      if (this.router.currentNavigation() === null) {
        untracked(() => this.closePrompt(true));
      }
    });
  }

  /** Called by unsavedChangesGuard; the router waits for the returned Promise. */
  confirmLeave(targetUrl: string): Promise<boolean> {
    // A prompt still open here belongs to a navigation this newer one has cancelled. Its Promise is
    // simply dropped: the router no longer listens, and settling it would log a "Stay" nobody chose.
    const active = this.document.activeElement;
    // If focus is inside the prompt (e.g. Back was pressed while it was open), keep the earlier
    // target: the prompt's buttons disappear once it is answered.
    if (!isInPrompt(active)) {
      this.returnFocusTo = active instanceof HTMLElement && active !== this.document.body ? active : null;
    }

    return new Promise<boolean>((resolve) => {
      this.prompt.set({ targetUrl, resolve });
      // Move focus once the prompt is in the DOM, so screen readers announce it.
      afterNextRender(() => this.stayButton()?.nativeElement.focus(), { injector: this.injector });
    });
  }

  protected answer(leave: boolean): void {
    const pending = this.prompt();
    if (!pending) {
      return;
    }
    if (leave) {
      // Discard now, as the button says. A later guard may still redirect this navigation (authGuard
      // does, on the admin page): the redirect is a new navigation that runs canDeactivate again,
      // and it must not ask a second time.
      this.discard();
    }
    // Only staying restores focus; when leaving, the next page takes it (core/a11y/route-focus.ts).
    this.closePrompt(!leave);
    pending.resolve(leave);
  }

  private closePrompt(restoreFocus: boolean): void {
    if (!this.prompt()) {
      return;
    }
    const active = this.document.activeElement;
    const focusWillBeLost = active === null || active === this.document.body || isInPrompt(active);
    this.prompt.set(null);
    if (restoreFocus && focusWillBeLost) {
      // Staying, with focus in the disappearing prompt (or already lost): return it to where it was
      // before the prompt opened, or to the first field.
      const target = this.returnFocusTo;
      if (target?.isConnected) {
        target.focus();
      } else {
        this.draftForm.title().focusBoundControl();
      }
    }
    this.returnFocusTo = null;
  }

  protected discard(): void {
    this.draft.set(this.store.saved());
  }

  protected onBeforeUnload(event: Event): void {
    if (this.hasUnsavedChanges()) {
      // Asks the browser to show its standard "Leave site?" confirmation.
      event.preventDefault();
    }
  }
}
