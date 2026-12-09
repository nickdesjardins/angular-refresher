import { Component } from '@angular/core';
import { Callout } from '../../../shared/ui/callout';
import { CodeBlock } from '../../../shared/ui/code-block';
import { DemoSection } from '../../../shared/ui/demo-section';
import { ThenNow } from '../../../shared/ui/then-now';
import * as snippets from '../rxjs.snippets';
import { FeatureCard } from './feature-card';
import { FeatureFilterCard } from './feature-filter-card';
import { GlossaryCard } from './glossary-card';

interface StatusRow {
  readonly status: string;
  readonly meaning: string;
}

/** Section 2: the three resource flavours side by side, each with its status() visible. */
@Component({
  selector: 'app-resources-section',
  imports: [Callout, CodeBlock, DemoSection, FeatureCard, FeatureFilterCard, GlossaryCard, ThenNow],
  template: `
    <app-demo-section
      heading="Async data as signals: httpResource(), resource() and rxResource()"
      sectionId="resources"
      summary="A resource turns 'load something for these parameters' into signals: value(), status(), error(), isLoading() and hasValue(). It refetches when its params change, cancels the stale load, and replaces the hand-written loading and error flags of older code."
    >
      <p class="max-w-3xl leading-relaxed text-slate-700">
        All three cards start <strong>idle</strong> because their params are undefined. Choose something, then
        try <code class="code-inline">reload()</code>, a local edit, the 404 id, the “boom” package, or the
        failure switch next to the activity log above. Every request shows up in that log.
      </p>

      <div class="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <app-feature-card />
        <app-feature-filter-card />
        <app-glossary-card />
      </div>

      <div class="panel">
        <h3 class="text-lg font-semibold text-slate-900">The six statuses</h3>
        <dl class="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 text-sm md:grid-cols-2">
          @for (row of statuses; track row.status) {
            <div>
              <dt class="font-mono font-semibold text-slate-900">{{ row.status }}</dt>
              <dd class="text-slate-700">{{ row.meaning }}</dd>
            </div>
          }
        </dl>
      </div>

      <app-code-block caption="resources/*-card.ts (the three declarations)" [code]="snippets.resourcesNow" />

      <app-callout kind="warning" heading="value() throws in the error state">
        <p>
          Check <code class="code-inline">hasValue()</code> (false on error) or switch on
          <code class="code-inline">status()</code> before reading <code class="code-inline">value()</code>. The
          same goes for <code class="code-inline">update()</code>, which reads the current value first.
        </p>
      </app-callout>

      <app-callout kind="note" heading="defaultValue changes what hasValue() means">
        <p>
          With <code class="code-inline">defaultValue: []</code> (the resource() and rxResource() cards),
          value() is an empty array instead of undefined while idle or loading, so hasValue() is already true
          then. Without a default (the httpResource() card), hasValue() also narrows the type:
          inside <code class="code-inline">if (feature.hasValue())</code>, value() is never undefined.
        </p>
      </app-callout>

      <app-callout kind="tip" heading="Cancellation is built in">
        <p>
          When params change, a resource aborts the previous load (an AbortSignal for resource(), an
          unsubscribe for rxResource() and httpResource()), which is switchMap() behaviour without writing
          switchMap(). Resources are meant for reading: send writes (POST, PUT, DELETE) with HttpClient,
          because a params change would abort a write that is still in flight.
        </p>
      </app-callout>

      <app-then-now
        heading="From loading and error flags to status()"
        [thenCode]="snippets.loadingFlagsThen"
        [nowCode]="snippets.resourceStatusNow"
        thenCaption="feature-detail.component.ts"
        nowCaption="resources/feature-card.ts"
      >
        <p>
          The older Angular component kept three fields in sync by hand (<code class="code-inline">feature</code>,
          <code class="code-inline">loading</code>, <code class="code-inline">error</code>), cancelled the previous
          request itself in <code class="code-inline">ngOnChanges</code>, and unsubscribed in
          <code class="code-inline">ngOnDestroy</code>. Forget one line and you get a spinner that never stops or
          an old response overwriting a newer one.
        </p>
        <p>
          A resource derives all of that from one reactive params function, and status() is a single value
          that cannot contradict itself.
        </p>
      </app-then-now>
    </app-demo-section>
  `,
})
export class ResourcesSection {
  protected readonly snippets = snippets;

  protected readonly statuses: readonly StatusRow[] = [
    { status: 'idle', meaning: 'params returned undefined: no request; value() is the defaultValue (or undefined).' },
    { status: 'loading', meaning: 'params changed and the first value for them is on its way; value() is the default.' },
    { status: 'reloading', meaning: 'reload() was called; value() keeps showing the previous result meanwhile.' },
    { status: 'resolved', meaning: 'The loader finished; value() holds its result.' },
    { status: 'error', meaning: 'The loader failed; error() says why, and reading value() throws.' },
    { status: 'local', meaning: 'set() or update() wrote the value; it stays until params change or reload().' },
  ];
}
