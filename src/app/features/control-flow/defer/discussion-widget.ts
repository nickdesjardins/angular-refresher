import { Component, inject, signal } from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';

interface Comment {
  readonly id: number;
  readonly author: string;
  readonly text: string;
}

const COMMENTS: readonly Comment[] = [
  { id: 1, author: 'returning-dev', text: 'The required track expression in @for finally made us think about row identity.' },
  { id: 2, author: 'template-tidy', text: 'Running ng generate @angular/core:control-flow converted most of our templates.' },
  { id: 3, author: 'lazy-loader', text: 'We moved a rarely used admin widget behind @defer and our initial bundle shrank.' },
];

/**
 * Deferred behind `@defer (when consented(); prefetch on idle)` in defer-when-demo.ts.
 * It stands in for a third-party embed (comments, chat, maps) that should only appear after the
 * user agrees.
 */
@Component({
  selector: 'app-discussion-widget',
  template: `
    <div class="rounded-lg border border-emerald-300 bg-emerald-50 p-4">
      <h4 class="font-semibold text-emerald-900">Discussion</h4>
      <ul class="mt-3 space-y-3">
        @for (comment of comments; track comment.id) {
          <li class="rounded-md bg-white p-3 text-sm shadow-sm">
            <p class="font-semibold text-slate-900">{{ comment.author }}</p>
            <p class="mt-1 text-slate-700">{{ comment.text }}</p>
            <button
              type="button"
              class="btn btn-secondary mt-2 px-2.5 py-1 text-xs"
              [attr.aria-pressed]="liked().includes(comment.id)"
              (click)="toggleLike(comment.id)"
            >
              <span aria-hidden="true">{{ liked().includes(comment.id) ? '♥' : '♡' }}</span>
              Helpful<span class="sr-only"> (comment by {{ comment.author }})</span>
            </button>
          </li>
        }
      </ul>
    </div>
  `,
  host: { class: 'block' },
})
export class DiscussionWidget {
  protected readonly comments = COMMENTS;
  protected readonly liked = signal<readonly number[]>([]);

  constructor() {
    inject(ActivityLog).add(
      'defer',
      'DiscussionWidget created: its lazy chunk loaded (@defer when consented(), prefetched on idle).',
      'success',
    );
  }

  protected toggleLike(id: number): void {
    // Immutable update: a new array, never push()/splice() on the current one.
    this.liked.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }
}
