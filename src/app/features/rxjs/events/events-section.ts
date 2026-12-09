import { Component, signal } from '@angular/core';
import { ActivityLogPanel } from '../../../core/activity-log/activity-log-panel';
import { Callout } from '../../../shared/ui/callout';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../rxjs.snippets';
import { PointerTracker } from './pointer-tracker';

/** Section 4: DOM events as streams, and proof that the subscription ends with the component. */
@Component({
  selector: 'app-events-section',
  imports: [ActivityLogPanel, Callout, DemoSection, PointerTracker, ThenNow],
  template: `
    <app-demo-section
      heading="Event streams: fromEvent(), throttleTime() and scan()"
      sectionId="events"
      summary="High-frequency DOM events are a natural stream: thin them out with throttleTime(), combine sources with merge(), and keep state with scan(). One rule has not changed: every subscription needs an end."
    >
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">Pointer and keyboard, merged into one stream</h3>
          <p class="mt-1 mb-4 text-sm text-slate-700">
            Destroy the tracker and watch the RxJS log: the subscription ends with the component, without an
            <code class="code-inline">ngOnDestroy()</code>.
          </p>
          <button type="button" class="btn btn-secondary mb-4" (click)="trackerShown.update((shown) => !shown)">
            {{ trackerShown() ? 'Destroy the tracker' : 'Create the tracker again' }}
          </button>
          @if (trackerShown()) {
            <app-pointer-tracker />
          } @else {
            <p class="rounded-lg border border-dashed border-slate-500 p-4 text-sm text-slate-700">
              The tracker component is destroyed. takeUntilDestroyed() completed its stream, so fromEvent()
              removed both DOM listeners.
            </p>
          }
        </div>

        <app-activity-log-panel
          heading="RxJS log"
          [sources]="['rxjs']"
          [live]="false"
          emptyText="Nothing yet. Destroy the tracker, or search at the top of the page: subscription teardown and debounced search terms are logged here."
          maxHeight="20rem"
        />
      </div>

      <app-callout kind="note" heading="takeUntilDestroyed() looks for a DestroyRef">
        <p>
          Called with no argument, it injects the DestroyRef of the component, directive or service being
          created, so it only works in an injection context: a field initializer or the constructor. The
          tracker subscribes in an afterNextRender() callback, after construction, so it injects
          <code class="code-inline">DestroyRef</code> up front and passes it in. You can also register any
          cleanup directly with <code class="code-inline">destroyRef.onDestroy(() => …)</code>.
        </p>
      </app-callout>

      <app-callout kind="legacy" heading="runOutsideAngular() for chatty events">
        <p>
          With zone.js, every DOM event, mousemove included, ran change detection for the whole application,
          so performance-minded older Angular code subscribed inside
          <code class="code-inline">ngZone.runOutsideAngular()</code> and re-entered with
          <code class="code-inline">ngZone.run()</code>. Angular 22 is zoneless: a listener added with fromEvent()
          renders nothing until it writes a signal, and here pointer moves do that at most every 100 ms.
        </p>
      </app-callout>

      <app-then-now
        heading="From a destroy$ Subject to takeUntilDestroyed()"
        [thenCode]="snippets.destroyThen"
        [nowCode]="snippets.destroyNow"
        thenCaption="pointer-tracker.component.ts"
        nowCaption="events/pointer-tracker.ts (excerpt)"
      >
        <p>
          The older Angular recipe needed four pieces that had to stay in sync: a
          <code class="code-inline">destroy$</code> Subject, <code class="code-inline">takeUntil(this.destroy$)</code>
          as the last operator of every stream, and <code class="code-inline">next()</code> plus
          <code class="code-inline">complete()</code> in <code class="code-inline">ngOnDestroy()</code>. Forgetting
          the <code class="code-inline">takeUntil()</code> or the <code class="code-inline">next()</code> call leaked
          listeners after the component was gone (<code class="code-inline">complete()</code> only tidied up the
          Subject).
        </p>
        <p>
          <code class="code-inline">takeUntilDestroyed()</code> is that recipe as one operator, tied to the
          DestroyRef. Like takeUntil(), keep it last in the pipe: an operator after it, such as a switchMap(),
          could keep its inner subscription running after the component is gone.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class EventsSection {
  protected readonly snippets = snippets;
  protected readonly trackerShown = signal(true);
}
