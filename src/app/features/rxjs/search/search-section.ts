import { Component } from '@angular/core';
import { ActivityLogPanel } from '../../../core/activity-log/activity-log-panel';
import { Callout } from '../../../shared/ui/callout';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../rxjs.snippets';
import { FailureModeControl } from '../shared/failure-mode-control';
import { GlossaryTypeahead } from './glossary-typeahead';

/**
 * Section 1: the debounced typeahead, next to the activity log that proves stale requests are
 * really cancelled. The log panel lives here, at the top, because the resource cards in the next
 * section send their requests through the same interceptors and show up in it too.
 */
@Component({
  selector: 'app-search-section',
  imports: [ActivityLogPanel, Callout, DemoSection, FailureModeControl, GlossaryTypeahead, ThenNow],
  template: `
    <app-demo-section
      heading="Debounced search: where RxJS still shines"
      sectionId="search"
      summary="Keystrokes are values spread over time. Waiting for a pause, skipping repeats and cancelling stale requests is the work RxJS operators were made for, and toObservable() and toSignal() connect that pipeline to signals at both ends."
    >
      <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div class="panel">
          <h3 class="text-lg font-semibold text-slate-900">Glossary typeahead</h3>
          <p class="mt-1 mb-4 text-sm text-slate-700">
            <code class="code-inline">GET /api/glossary?q=</code> through the real interceptor chain: every
            request, retry and cancellation appears in the activity log.
          </p>
          <app-glossary-typeahead />
        </div>

        <div class="space-y-6">
          <app-activity-log-panel
            heading="Activity log: HTTP, server and RxJS events"
            [sources]="['http', 'server', 'rxjs']"
            emptyText="Nothing yet. Type in the search box: requests (→), responses (←), retries (↻) and cancellations (⨯) show up here."
            maxHeight="22rem"
          />
          <app-failure-mode-control />
        </div>
      </div>

      <app-callout kind="tip" heading="What to try">
        <ul class="list-disc space-y-1 pl-5">
          <li>
            Type “resource” with a short pause (about half a second) after each letter: every pause sends a
            request, and the next term cancels it before the fake server's 600 ms reply. The log shows
            “⨯ … cancelled”.
          </li>
          <li>
            Type it quickly: only one request, because debounceTime() lets a term through only after a 300 ms
            pause.
          </li>
          <li>
            After a search, add a letter and delete it again within 300 ms: no request at all, because
            distinctUntilChanged() drops a term equal to the previous one.
          </li>
          <li>
            Search “boom”: a 500, retried once by the retry interceptor, then the error state. Type another term
            and the search still works.
          </li>
          <li>Choose “Fail every request” above to get the error state for any term.</li>
        </ul>
      </app-callout>

      <app-then-now
        heading="From Http, patch operators and ngOnDestroy to HttpClient, pipe() and toSignal()"
        [thenCode]="snippets.searchThen"
        [nowCode]="snippets.searchNow"
        thenCaption="glossary-search.component.ts"
        nowCaption="search/glossary-search.ts + glossary-typeahead.ts"
      >
        <p>
          In older Angular versions the <code class="code-inline">Http</code> service returned a raw response you
          unpacked with <code class="code-inline">res.json()</code>. Operators were patched onto every Observable by
          side-effect imports and chained with dots, the component subscribed in
          <code class="code-inline">ngOnInit</code> and had to remember to unsubscribe in
          <code class="code-inline">ngOnDestroy</code>, and a <code class="code-inline">.catch()</code> at the end
          replaced the stream, so one failed request ended the search for good.
        </p>
        <p>
          Now <code class="code-inline">HttpClient</code> returns parsed, typed JSON, operators are plain functions
          combined in <code class="code-inline">pipe()</code> (unused ones are tree-shaken), the query is a
          signal bridged with <code class="code-inline">toObservable()</code>, and
          <code class="code-inline">toSignal()</code> both feeds the template and unsubscribes on destroy. The
          <code class="code-inline">catchError()</code> sits inside <code class="code-inline">switchMap()</code>, so
          an error ends one request, not the stream.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class SearchSection {
  protected readonly snippets = snippets;
}
