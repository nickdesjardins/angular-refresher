import { AsyncPipe } from '@angular/common';
import { Component } from '@angular/core';
import { Observable, scan, startWith, Subject } from 'rxjs';

type InboxEvent = 'received' | 'read-all';

/**
 * `@let value = obs$ | async;` versus the old "if + as" unwrapping, live.
 *
 * Observables still reach templates in modern apps: HttpClient, the Router, forms valueChanges and
 * many existing services return them. (In new code, local state like this counter would simply be
 * a signal. It is an Observable here to stand in for such an API.)
 *
 * The left card unwraps the stream once with @let and shows every value, including 0.
 * The right card uses `@if (unread$ | async; as count)`, the direct translation of the older
 * Angular idiom. It needs a second subscription, and it renders nothing when the count is 0 because
 * 0 is falsy. That was a classic bug in older Angular code ("You have 0 messages" never showed up).
 */
@Component({
  selector: 'app-unread-counter',
  imports: [AsyncPipe],
  template: `
    <div class="panel space-y-5">
      <div>
        <h3 class="text-lg font-semibold text-slate-900">Unwrapping an Observable with &#64;let</h3>
        <p class="mt-1 leading-relaxed text-slate-700">
          Mark everything as read and compare the two cards: only the &#64;let version can show zero.
        </p>
      </div>

      <div class="flex flex-wrap gap-2">
        <button type="button" class="btn btn-secondary" (click)="receive()">Receive a message</button>
        <button type="button" class="btn btn-secondary" (click)="markAllRead()">Mark all as read</button>
      </div>

      @let unread = unread$ | async;

      <div role="status" class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="rounded-lg border border-emerald-600 bg-emerald-50 p-4">
          <p class="font-mono text-xs font-semibold text-emerald-900">&#64;let unread = unread$ | async;</p>
          <p class="mt-2 text-slate-900">
            You have <strong>{{ unread }}</strong> unread {{ unread === 1 ? 'message' : 'messages' }}.
          </p>
        </div>
        <div class="rounded-lg border border-slate-400 bg-slate-50 p-4">
          <p class="font-mono text-xs font-semibold text-slate-800">&#64;if (unread$ | async; as count)</p>
          @if (unread$ | async; as count) {
            <p class="mt-2 text-slate-900">
              You have <strong>{{ count }}</strong> unread {{ count === 1 ? 'message' : 'messages' }}.
            </p>
          } @else {
            <p class="mt-2 text-slate-700">Nothing rendered: the count is 0, and 0 is falsy.</p>
          }
        </div>
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class UnreadCounter {
  private readonly inbox = new Subject<InboxEvent>();

  /**
   * Synchronous start value, no timers: the prerendered HTML and the first browser render agree.
   */
  protected readonly unread$: Observable<number> = this.inbox.pipe(
    scan((count, event) => (event === 'received' ? count + 1 : 0), 2),
    startWith(2),
  );

  protected receive(): void {
    this.inbox.next('received');
  }

  protected markAllRead(): void {
    this.inbox.next('read-all');
  }
}
