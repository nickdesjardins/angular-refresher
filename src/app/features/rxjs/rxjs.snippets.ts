/**
 * Code samples for the RxJS lab, rendered by <app-code-block> and <app-then-now>.
 *
 * "Then" samples are older Angular / RxJS 5 code (the legacy patterns live ONLY here, as strings).
 * "Now" samples are condensed from the real files named in their captions.
 * Inside these template literals, nested backticks and dollar-brace sequences are escaped.
 */

// ── Section 1: debounced search ─────────────────────────────────────────────────────────────

export const searchThen = `
  // Older Angular + RxJS 5
  import { Component, OnDestroy, OnInit } from '@angular/core';
  import { FormControl } from '@angular/forms';
  import { Http } from '@angular/http';
  import { Observable } from 'rxjs/Observable';
  import { Subscription } from 'rxjs/Subscription';
  // Patch imports: each one adds an operator to EVERY Observable in the app.
  import 'rxjs/add/observable/of';
  import 'rxjs/add/operator/catch';
  import 'rxjs/add/operator/debounceTime';
  import 'rxjs/add/operator/distinctUntilChanged';
  import 'rxjs/add/operator/map';
  import 'rxjs/add/operator/switchMap';

  @Component({
    selector: 'app-glossary-search',
    template: \`
      <input [formControl]="query" placeholder="Search">
      <p *ngIf="loading">Searching…</p>
      <p *ngIf="error">{{ error }}</p>
      <ul><li *ngFor="let entry of results">{{ entry.name }}</li></ul>
    \`,
  })
  export class GlossarySearchComponent implements OnInit, OnDestroy {
    query = new FormControl('');
    results: GlossaryEntry[] = [];
    loading = false;
    error: string;
    private subscription: Subscription;

    constructor(private http: Http) {}

    ngOnInit() {
      this.subscription = this.query.valueChanges
        .debounceTime(300)
        .distinctUntilChanged()
        .switchMap(q => {
          this.loading = true;
          return this.http.get('/api/glossary?q=' + encodeURIComponent(q))
            .map(res => res.json() as GlossaryEntry[]);
        })
        // At the END of the chain: the first error replaces the whole
        // stream, and the search box stops working for good.
        .catch(() => {
          this.error = 'Search failed';
          return Observable.of([]);
        })
        .subscribe(results => {
          this.loading = false;
          this.results = results;
        });
    }

    ngOnDestroy() {
      this.subscription.unsubscribe(); // forget this and it leaks
    }
  }
`;

export const searchNow = `
  // search/glossary-search.ts (condensed; the real one also merges in a retries Subject)
  @Service({ autoProvided: false }) // listed in the typeahead's providers
  export class GlossarySearch {
    private readonly http = inject(HttpClient);

    /** What the user typed: plain state, so a signal. */
    readonly query = signal('');

    readonly state = toSignal(
      toObservable(this.query).pipe(
        map((query) => query.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((term) => this.search(term)), // cancels the stale request
      ),
      { initialValue: INITIAL_STATE }, // { kind: 'idle', term: '' }
    );

    private search(term: string): Observable<SearchState> {
      if (term.length < 2) {
        return of<SearchState>({ kind: 'idle', term });
      }
      return this.http.get<GlossaryEntry[]>('/api/glossary', { params: { q: term } }).pipe(
        map((results): SearchState =>
          results.length > 0 ? { kind: 'results', term, results } : { kind: 'empty', term },
        ),
        // INSIDE switchMap: an error ends this request, not the search.
        catchError((error: unknown) =>
          of<SearchState>({ kind: 'error', term, message: describeHttpError(error) }),
        ),
        startWith<SearchState>({ kind: 'loading', term }),
      );
    }
  }

  // search/glossary-typeahead.ts (template excerpt)
  <input #box type="search" [value]="search.query()" (input)="search.query.set(box.value)" />
  @let state = search.state();
  @switch (state.kind) {
    @case ('loading') { <p>Waiting for the server…</p> }
    @case ('results') { <app-glossary-list [entries]="state.results" /> }
    @case ('empty') { <p>Nothing for “{{ state.term }}”.</p> }
    @case ('error') { <p>{{ state.message }}</p> <button type="button" (click)="retry()">Retry</button> }
    @case ('idle') { … }
    <!-- never(state): compile error if SearchState gains a kind without a @case -->
    @default never(state);
  }
`;

// ── Section 2: resources ────────────────────────────────────────────────────────────────────

export const resourcesNow = `
  // httpResource(): a GET described by a reactive function (resources/feature-card.ts)
  readonly featureId = signal<string | undefined>(undefined);
  readonly feature = httpResource<AngularFeature>(() => {
    const id = this.featureId();
    return id ? \`/api/features/\${encodeURIComponent(id)}\` : undefined; // undefined → idle
  });

  // resource(): any Promise-based loader; honour abortSignal (resources/feature-filter-card.ts)
  readonly features = resource({
    params: () => {
      const q = this.filter().trim();
      return q ? { q } : undefined;
    },
    loader: ({ params, abortSignal }) =>
      firstValueFrom(
        this.http
          .get<AngularFeature[]>('/api/features', { params: { q: params.q } })
          // abort event → unsubscribe → HttpClient cancels the request
          .pipe(takeUntil(fromEvent(abortSignal, 'abort'))),
      ),
    defaultValue: [],
  });

  // rxResource(): the loader returns an Observable (resources/glossary-card.ts)
  readonly entries = rxResource({
    params: () => this.pkg(),
    stream: ({ params }) =>
      this.http
        .get<GlossaryEntry[]>('/api/glossary', { params: { q: params } })
        .pipe(map((entries) => entries.filter((entry) => entry.pkg === params))),
    defaultValue: [],
  });

  // All three: value(), status(), error(), isLoading(), hasValue(), reload(), set(), update()
`;

export const loadingFlagsThen = `
  // Older Angular
  import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
  import { Http } from '@angular/http';
  import { Subscription } from 'rxjs/Subscription';
  import 'rxjs/add/operator/map';

  @Component({
    selector: 'app-feature-detail',
    template: \`
      <p *ngIf="loading">Loading…</p>
      <p *ngIf="error" class="error">{{ error }}</p>
      <div *ngIf="feature && !loading">
        <h3>{{ feature.name }}</h3>
        <p>{{ feature.summary }}</p>
      </div>
    \`,
  })
  export class FeatureDetailComponent implements OnChanges, OnDestroy {
    @Input() featureId: string;

    feature: Feature;
    loading = false;
    error: string;
    private request: Subscription;

    constructor(private http: Http) {}

    ngOnChanges() {
      if (this.request) {
        this.request.unsubscribe(); // cancel the previous request by hand
      }
      if (!this.featureId) {
        return;
      }
      this.loading = true;
      this.error = null;
      this.request = this.http.get('/api/features/' + this.featureId)
        .map(res => res.json() as Feature)
        .subscribe(
          feature => {
            this.feature = feature;
            this.loading = false;
          },
          response => {
            this.error = 'Could not load the feature (' + response.status + ')';
            this.loading = false; // forget this line: a spinner that never stops
          },
        );
    }

    ngOnDestroy() {
      if (this.request) {
        this.request.unsubscribe();
      }
    }
  }
`;

export const resourceStatusNow = `
  // Angular 22 (resources/feature-card.ts, condensed)
  @Component({
    selector: 'app-feature-card',
    template: \`
      @switch (feature.status()) {
        @case ('idle') { <p>Pick a feature. No request has been sent.</p> }
        @case ('loading') { <p>Loading…</p> }
        @case ('error') { <p>{{ errorText() }}</p> }
        @default {
          <!-- resolved, reloading or local -->
          @if (feature.hasValue()) {
            <p>{{ feature.value().name }}</p>
          }
        }
      }
      <button type="button" (click)="feature.reload()">reload()</button>
    \`,
  })
  export class FeatureCard {
    // An input() would do just as well as a signal here: any signal the function reads.
    readonly featureId = signal<string | undefined>(undefined);

    readonly feature = httpResource<AngularFeature>(() => {
      const id = this.featureId();
      return id ? \`/api/features/\${encodeURIComponent(id)}\` : undefined;
    });

    readonly errorText = computed(() => describeHttpError(this.feature.error()));
  }
`;

// ── Section 3: flattening operators ─────────────────────────────────────────────────────────

export const laneExcerpt = `
  // flattening/flattening-lane.ts (types omitted). The only line that differs between the lanes:
  const FLATTEN = {
    switchMap: (project) => switchMap(project),
    mergeMap: (project) => mergeMap(project),
    concatMap: (project) => concatMap(project),
    exhaustMap: (project) => exhaustMap(project),
  };

  this.run$ = this.requests.pipe(FLATTEN[operator]((request) => this.track(request, send)));

  // Each request is wrapped so the lane sees when it starts and how it ends.
  private track(request: LaneRequest, send: LaneSend): Observable<unknown> {
    // defer(): runs when the operator SUBSCRIBES, which is later than the click
    // when concatMap queued the request.
    return defer(() => {
      let settled = false;
      this.patch(request.id, { status: 'running', startedAt: this.now() });
      return send(request).pipe(
        tap({
          complete: () => { settled = true; this.patch(request.id, { status: 'completed', endedAt: this.now() }); },
          error: () => { settled = true; this.patch(request.id, { status: 'failed', endedAt: this.now() }); },
        }),
        catchError(() => EMPTY), // one failed request must not end the lane
        // finalize() also runs on unsubscribe: switchMap moved on, or Reset.
        finalize(() => {
          if (!settled) {
            this.patch(request.id, { status: 'cancelled', endedAt: this.now() });
          }
        }),
      );
    });
  }

  // flattening-playground.ts: ONE subscription runs all four lanes; Reset re-subscribes.
  this.restart$
    .pipe(
      startWith(undefined),
      switchMap(() => merge(...this.laneModels.map((lane) => lane.run$))),
      takeUntilDestroyed(), // the constructor is an injection context, so no argument needed
    )
    .subscribe();
`;

export const operatorsThen = `
  // Older Angular + RxJS 5, inside a component with constructor(private http: Http)
  import { Subject } from 'rxjs/Subject';
  import 'rxjs/add/operator/concatMap';
  import 'rxjs/add/operator/exhaustMap';
  import 'rxjs/add/operator/map';
  import 'rxjs/add/operator/mergeMap'; // also adds the flatMap alias
  import 'rxjs/add/operator/switchMap';

  const clicks = new Subject<number>();
  const echo = (n: number) =>
    this.http.get('/api/echo?value=' + n).map(res => res.json());

  clicks.switchMap(echo).subscribe(show);  // latest wins
  clicks.flatMap(echo).subscribe(show);    // all at once (flatMap = mergeMap)
  clicks.concatMap(echo).subscribe(show);  // one after another
  clicks.exhaustMap(echo).subscribe(show); // ignore clicks while busy
`;

export const operatorsNow = `
  // Angular 22 + RxJS 7: operators are functions, combined with pipe()
  import { concatMap, exhaustMap, mergeMap, Subject, switchMap } from 'rxjs';

  const clicks = new Subject<number>();
  const echo = (n: number) =>
    this.http.get<EchoResponse>('/api/echo', { params: { value: n } });

  clicks.pipe(switchMap(echo));  // latest wins: the running request is cancelled
  clicks.pipe(mergeMap(echo));   // all at once, answers in any order
  clicks.pipe(concatMap(echo));  // one after another, in click order
  clicks.pipe(exhaustMap(echo)); // clicks while a request runs are ignored

  // …then subscribe once: toSignal(), the async pipe,
  // or subscribe() with takeUntilDestroyed().
`;

// ── Section 4: event streams ────────────────────────────────────────────────────────────────

export const destroyThen = `
  // Older Angular + RxJS 5
  import { AfterViewInit, Component, ElementRef, NgZone, OnDestroy, ViewChild } from '@angular/core';
  import { Observable } from 'rxjs/Observable';
  import { Subject } from 'rxjs/Subject';
  import 'rxjs/add/observable/fromEvent';
  import 'rxjs/add/operator/takeUntil';
  import 'rxjs/add/operator/throttleTime';

  @Component({
    selector: 'app-pointer-tracker',
    template: \`<div #pad class="pad"></div> <p>{{ x }} × {{ y }}</p>\`,
  })
  export class PointerTrackerComponent implements AfterViewInit, OnDestroy {
    @ViewChild('pad') pad: ElementRef;
    x = 0;
    y = 0;
    private destroy$ = new Subject<void>();

    constructor(private zone: NgZone) {}

    ngAfterViewInit() {
      // zone.js runs change detection after EVERY event: listen outside Angular…
      this.zone.runOutsideAngular(() => {
        Observable.fromEvent<MouseEvent>(this.pad.nativeElement, 'mousemove')
          .throttleTime(100)
          .takeUntil(this.destroy$) // must stay the last operator
          .subscribe(event => {
            // …and step back in only for the updates that should render.
            this.zone.run(() => {
              this.x = event.offsetX;
              this.y = event.offsetY;
            });
          });
      });
    }

    ngOnDestroy() {
      this.destroy$.next();
      this.destroy$.complete();
    }
  }
`;

export const destroyNow = `
  // Angular 22 (events/pointer-tracker.ts, condensed)
  export class PointerTracker {
    private readonly destroyRef = inject(DestroyRef);
    private readonly pad = viewChild.required<ElementRef<HTMLElement>>('pad');
    protected readonly state = signal(INITIAL_STATE);

    constructor() {
      // The element exists once the view has rendered.
      afterNextRender(() => this.listen(this.pad().nativeElement));
    }

    private listen(pad: HTMLElement): void {
      const moves$ = fromEvent<PointerEvent>(pad, 'pointermove').pipe(
        throttleTime(100, asyncScheduler, { leading: true, trailing: true }),
        map((event): TrackerAction => ({ kind: 'move-to', ...toPercent(event, pad) })),
      );
      const nudges$ = fromEvent<KeyboardEvent>(pad, 'keydown').pipe(
        filter((event) => KEY_DELTAS.has(event.key)),
        tap((event) => event.preventDefault()),
        map((event): TrackerAction => {
          const [dx, dy] = KEY_DELTAS.get(event.key) ?? [0, 0];
          return { kind: 'nudge', dx, dy };
        }),
      );

      merge(moves$, nudges$)
        .pipe(
          scan(reduce, INITIAL_STATE), // Array.reduce(), but over time
          // Not the constructor, so no injection context: pass the DestroyRef.
          takeUntilDestroyed(this.destroyRef),
        )
        // No zone.run(): writing a signal is what schedules rendering.
        .subscribe((state) => this.state.set(state));
    }
  }
`;

// ── Section 5: bridging ─────────────────────────────────────────────────────────────────────

export const bridgeNow = `
  // bridge/to-signal-demo.ts: a BehaviorSubject store, read as signals
  protected readonly count = toSignal(this.store.count$, { requireSync: true }); // Signal<number>
  protected readonly doubled = computed(() => this.count() * 2);
  protected readonly lagging = toSignal(this.store.count$.pipe(delay(1000)), { initialValue: 0 });
  // With no options, the type would be Signal<number | undefined>:
  // nothing would promise a value before the first emission.

  // bridge/to-observable-demo.ts
  private readonly value = signal(0);

  constructor() {
    // Emits from an effect: after the click handler returns, and only the latest value.
    // Completes when the component is destroyed, so no takeUntilDestroyed() is needed.
    toObservable(this.value).subscribe((value) => this.add('observable', \`subscriber received \${value}\`));
  }

  protected setThreeTimes(): void {
    this.value.set(1);
    this.value.set(2);
    this.value.set(3); // the subscriber only ever sees 3
  }

  // outputFromObservable(): an output fed by a stream (not part of the demos)
  readonly countChange = outputFromObservable(this.store.count$.pipe(skip(1)));
`;

export const asyncPipeThen = `
  // Older Angular
  import { Component } from '@angular/core';
  import { Http } from '@angular/http';
  import { Observable } from 'rxjs/Observable';
  import 'rxjs/add/operator/map';

  @Component({
    selector: 'app-feature-list',
    template: \`
      <ul *ngIf="features$ | async as features; else loading">
        <li *ngFor="let feature of features">{{ feature.name }}</li>
      </ul>
      <!-- A second async pipe is a second subscription: a second request. -->
      <p>{{ (features$ | async)?.length }} features</p>
      <ng-template #loading><p>Loading…</p></ng-template>
    \`,
  })
  export class FeatureListComponent {
    features$: Observable<Feature[]>;

    constructor(http: Http) {
      this.features$ = http.get('/api/features').map(res => res.json());
    }
  }
`;

export const toSignalNow = `
  // Angular 22
  @Component({
    selector: 'app-feature-list',
    template: \`
      @if (features(); as list) {
        <ul>
          @for (feature of list; track feature.id) {
            <li>{{ feature.name }}</li>
          }
        </ul>
        <p>{{ count() }} features</p>
      } @else {
        <p>Loading…</p>
      }
    \`,
  })
  export class FeatureList {
    // One subscription, made here, ended when the component is destroyed.
    // (For a plain GET like this, httpResource() is even better: it adds status() and error().)
    protected readonly features = toSignal(inject(HttpClient).get<AngularFeature[]>('/api/features'));
    protected readonly count = computed(() => this.features()?.length ?? 0);
  }
`;

// ── Section 6: when you don't need RxJS ─────────────────────────────────────────────────────

export const debouncedNow = `
  // EXPERIMENTAL in Angular 22.0: debounced() may change in a minor release.
  import { httpResource } from '@angular/common/http';
  import { debounced, signal } from '@angular/core';

  protected readonly query = signal('');

  // A Resource whose value() is the query once it has been stable for 300 ms.
  protected readonly settledQuery = debounced(() => this.query().trim(), 300);

  // Re-runs when settledQuery.value() changes; the stale request is cancelled.
  protected readonly results = httpResource<GlossaryEntry[]>(
    () => {
      const q = this.settledQuery.value();
      return q.length >= 2 ? { url: '/api/glossary', params: { q } } : undefined;
    },
    { defaultValue: [] },
  );
`;

export const storeThen = `
  // Older Angular + RxJS 5
  import { Injectable } from '@angular/core';
  import { BehaviorSubject } from 'rxjs/BehaviorSubject';
  import { Observable } from 'rxjs/Observable';
  import 'rxjs/add/operator/map';

  @Injectable() // + providers: [CartService] in an NgModule
  export class CartService {
    private itemsSubject = new BehaviorSubject<CartItem[]>([]);

    items$: Observable<CartItem[]> = this.itemsSubject.asObservable();
    total$: Observable<number> = this.items$.map(items =>
      items.reduce((sum, item) => sum + item.price * item.quantity, 0));

    get items(): CartItem[] {
      return this.itemsSubject.getValue();
    }

    add(item: CartItem) {
      this.itemsSubject.next([...this.items, item]);
    }
  }
  // Every reader: items$ | async in the template, or subscribe() + unsubscribe().
`;

export const storeNow = `
  // Angular 22
  import { computed, Service, signal } from '@angular/core';

  @Service() // a root singleton: no NgModule, no providers array
  export class CartStore {
    private readonly _items = signal<readonly CartItem[]>([]);

    readonly items = this._items.asReadonly();
    readonly total = computed(() =>
      this._items().reduce((sum, item) => sum + item.price * item.quantity, 0),
    );

    add(item: CartItem): void {
      this._items.update((items) => [...items, item]);
    }
  }
  // Every reader: cart.items() and cart.total(), in templates, computed() or plain code.
`;
