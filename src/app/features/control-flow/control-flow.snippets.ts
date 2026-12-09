/**
 * Code samples for the Control Flow & Deferrable Views lab.
 *
 * Samples are plain strings rendered by <app-code-block>, never template markup: Angular would
 * parse `@if`, `{` and `}` inside a template. "Now" samples mirror the real templates in this
 * folder (trimmed). "Then" samples show the older Angular equivalent and are the only place where
 * the legacy directives appear.
 */

/** ThenNow headings that name older Angular directives (kept here, next to the legacy samples). */
export const thenNowHeadings = {
  if: 'From *ngIf with an else template to @if / @else if / @else',
  for: 'From *ngFor with trackBy to @for with track',
  switch: 'From [ngSwitch] to @switch',
  let: 'From "*ngIf … as" to @let',
  defer: 'From route-only lazy loading to @defer',
} as const;

// ------------------------------------------------------------------------------------------------
// @if / @else if / @else (if-else/bundle-budget.ts)
// ------------------------------------------------------------------------------------------------

export const ifThen = `
  <!-- budget-check.component.html (older Angular) -->
  <!-- No "else if": every extra branch was another *ngIf ... else <ng-template>. -->
  <p *ngIf="sizeKb <= 150; else checkBudget">Tiny.</p>
  <ng-template #checkBudget>
    <p *ngIf="sizeKb <= warningKb; else checkError">Within budget.</p>
  </ng-template>
  <ng-template #checkError>
    <p *ngIf="sizeKb <= errorKb; else overError">Budget warning.</p>
  </ng-template>
  <ng-template #overError>
    <p>Budget error.</p>
  </ng-template>

  <!-- "as" kept the condition's value; 0 still hid the block. -->
  <p *ngIf="overWarningBy as overBy">{{ overBy }} kB over the warning budget.</p>
`;

export const ifNow = `
  @if (sizeKb() <= 150) {
    <p>Tiny.</p>
  } @else if (sizeKb() <= warningKb) {
    <p>Within budget.</p>
  } @else if (sizeKb() <= errorKb) {
    <p>Budget warning.</p>
  } @else {
    <p>Budget error.</p>
  }

  @if (overWarningBy(); as overBy) {
    <p>{{ overBy }} kB over the warning budget.</p>
  } @else {
    <p>Not over the warning budget.</p>
  }
`;

// ------------------------------------------------------------------------------------------------
// @for with track (for-track/track-compare.ts)
// ------------------------------------------------------------------------------------------------

export const forThen = `
  <!-- fruit-list.component.html (older Angular) -->
  <ol>
    <li *ngFor="let fruit of fruits; let i = index; let first = first;
                let last = last; let even = even; let odd = odd;
                trackBy: trackById"
        [class.zebra]="even">
      {{ i + 1 }}. {{ fruit.name }}
      <span *ngIf="first">first</span>
      <span *ngIf="last">last</span>
    </li>
    <!-- No built-in "empty" case: one more *ngIf. -->
    <li *ngIf="fruits.length === 0">No fruit left.</li>
  </ol>

  <!-- fruit-list.component.ts
       trackById(index: number, fruit: Fruit) { return fruit.id; }
       trackBy was optional. Without it NgFor tracked items by object
       identity, so replacing the array with fresh objects (say, after a
       refetch) destroyed and re-created every row. -->
`;

export const forNow = `
  <ol>
    @for (
      fruit of fruits();
      track fruit.id;
      let i = $index, count = $count, first = $first, last = $last, even = $even, odd = $odd
    ) {
      <li [class.bg-white]="even" [class.bg-slate-50]="odd">
        {{ i + 1 }}/{{ count }}
        @if (first) { <span>first</span> }
        @if (last) { <span>last</span> }
        <app-tracked-row [item]="fruit" strategy="id" />
      </li>
    } @empty {
      <li>No fruit left. Insert one or reset.</li>
    }
  </ol>

  <!-- The second list is identical except for: track $index -->
`;

// ------------------------------------------------------------------------------------------------
// @switch (switch/build-board.ts, switch/build-status-badge.ts)
// ------------------------------------------------------------------------------------------------

export const switchThen = `
  <!-- build-board.component.html (older Angular) -->
  <ng-container [ngSwitch]="viewMode">
    <ul *ngSwitchCase="'cards'">…</ul>
    <table *ngSwitchCase="'table'">…</table>
    <ul *ngSwitchCase="'list'">…</ul>
  </ng-container>

  <!-- One value per case: sharing markup meant duplicating it. -->
  <ng-container [ngSwitch]="build.status">
    <span *ngSwitchCase="'queued'">In progress</span>
    <span *ngSwitchCase="'running'">In progress</span>
    <span *ngSwitchCase="'passed'">Passed</span>
    <span *ngSwitchDefault>Unknown status</span>
  </ng-container>
`;

export const switchNow = `
  <!-- build-board.ts: a closed union, checked for exhaustiveness -->
  @let mode = viewMode();
  @switch (mode) {
    @case ('cards') { <ul>…</ul> }
    @case ('table') { <table>…</table> }
    @case ('list') { <ul>…</ul> }
    @default never;
  }

  <!-- build-status-badge.ts: grouped cases and a real @default -->
  @switch (status()) {
    @case ('queued')
    @case ('running') { <span>In progress ({{ status() }})</span> }
    @case ('passed') { <span>Passed</span> }
    @case ('failed')
    @case ('cancelled') { <span>Stopped ({{ status() }})</span> }
    @default { <span>Unknown status: {{ status() }}</span> }
  }
`;

// ------------------------------------------------------------------------------------------------
// @let (let/order-summary.ts, let/unread-counter.ts)
// ------------------------------------------------------------------------------------------------

export const letThen = `
  <!-- inbox.component.html (older Angular): "*ngIf ... as" to unwrap an Observable once -->
  <p *ngIf="unread$ | async as unread; else noCount">
    You have {{ unread }} unread messages.
  </p>
  <ng-template #noCount>
    <!-- Shown before the first value AND whenever the count is 0 (falsy). -->
    <p>Loading…</p>
  </ng-template>

  <!-- Derived values were repeated in every binding (or moved to a getter
       that re-ran on every change detection). Before v5, the currency pipe
       needed symbolDisplay=true to print "$" instead of "USD". -->
  <p>Subtotal: {{ price * qty | currency:'USD':true }}</p>
  <p>Total: {{ price * qty + shipping | currency:'USD':true }}</p>
`;

export const letNow = `
  <!-- order-summary.ts -->
  @let subtotal = price() * qty();
  @let shipping = subtotal >= freeShippingFrom ? 0 : shippingFee;
  @let total = subtotal + shipping;
  <dd>{{ subtotal | currency }}</dd>
  <dd>{{ total | currency }}</dd>

  <!-- unread-counter.ts: one subscription, and 0 is displayed like any other value -->
  @let unread = unread$ | async;
  <p>You have {{ unread }} unread messages.</p>
`;

export const letRules = `
  <!-- Read-only: a @let is kept up to date by Angular, you never assign it. -->
  @let total = subtotal + shipping;
  <button (click)="total = 0">Reset</button>
  <!-- error NG8015: Cannot assign to @let declaration 'total'. -->

  <!-- Not hoisted: declare before use. -->
  {{ later }}
  @let later = 2;
  <!-- error NG8016: Cannot read @let declaration 'later' before it has been defined. -->

  <!-- Scope: the view where it is declared, plus the views nested inside it.
       Every @if, @for, @switch case and @defer block creates a nested view. -->
  @let outer = 1;
  @if (show()) {
    @let inner = outer + 1;  <!-- outer is visible in here -->
    {{ inner }}
  }
  {{ inner }}                <!-- error: inner only exists inside the @if -->
`;

// ------------------------------------------------------------------------------------------------
// @defer (defer/*.ts)
// ------------------------------------------------------------------------------------------------

export const deferThen = `
  <!-- dashboard.component.html (older Angular) -->
  <h2>Sales</h2>
  <app-heavy-chart [data]="sales"></app-heavy-chart>

  <!-- HeavyChartComponent is declared in DashboardModule, so its code (and
       its charting library) ships with the dashboard, whether or not anyone
       scrolls down to it. Lazy loading existed per ROUTE only:
         { path: 'reports', loadChildren: './reports/reports.module#ReportsModule' }
       Loading one widget later meant wiring it up by hand with
       SystemJsNgModuleLoader, ComponentFactoryResolver,
       ViewContainerRef.createComponent() and entryComponents.
       Few teams bothered. -->
`;

export const deferNow = `
  <!-- dashboard.ts (Angular 22) -->
  <h2>Sales</h2>
  @defer (on viewport; prefetch on idle) {
    <app-heavy-chart [data]="sales()" />
  } @placeholder (minimum 500ms) {
    <div class="chart-placeholder">Sales chart</div>
  } @loading (after 100ms; minimum 1s) {
    <p>Loading the chart…</p>
  } @error {
    <p>The chart could not be loaded.</p>
  }

  <!-- HeavyChart is standalone and referenced only inside the block, so the
       compiler emits import('./heavy-chart') and the bundler gives it its
       own chunk. Routes are lazy too:
         loadComponent: () => import('./reports/reports').then((m) => m.Reports) -->
`;

export const deferInteractionNow = `
  @defer (on interaction(loadPanelButton); prefetch on hover(loadPanelButton)) {
    <app-feature-data-panel />
  } @placeholder {
    <div>
      <p>The data panel's code has not been downloaded yet.</p>
      <button #loadPanelButton type="button">Load the data panel</button>
    </div>
  } @loading (after 100ms; minimum 500ms) {
    <p>Downloading the data panel…</p>
  } @error {
    <p role="alert">The data panel's JavaScript chunk could not be downloaded.</p>
  }
`;

export const deferHoverNow = `
  <a #cheatSheetLink routerLink="/then-vs-now">Open the Then → Now cheat sheet</a>

  @defer (on hover(cheatSheetLink)) {
    <app-cheat-sheet-preview />
  } @placeholder {
    <p>The preview appears once the link above is hovered or focused.</p>
  } @error {
    <p role="alert">The preview could not be downloaded.</p>
  }
`;

export const deferTimerNow = `
  <button type="button" (click)="armed.set(!armed())">…</button>

  <!-- Each time armed() becomes true, @if creates a NEW @defer block:
       a new placeholder and a new 3-second timer. -->
  @if (armed()) {
    @defer (on timer(3s)) {
      <app-feedback-prompt />
    } @placeholder {
      <p>Waiting for the 3-second timer…</p>
    } @error {
      <p role="alert">The prompt could not be downloaded.</p>
    }
  }
`;

export const deferWhenNow = `
  <input #consentBox type="checkbox" [id]="checkboxId" [checked]="consented()"
         (change)="consented.set(consentBox.checked)" />
  <label [for]="checkboxId">I agree to load the discussion widget</label>

  @defer (when consented(); prefetch on idle) {
    <app-discussion-widget />
  } @placeholder {
    <p>The widget renders after you agree.</p>
  } @error {
    <p role="alert">The widget could not be downloaded.</p>
  }
`;

export const deferViewportNow = `
  @defer (on viewport; on interaction(loadChartButton)) {
    <!-- Takes focus (its heading) only if the button below was focused or clicked. -->
    <app-feature-chart [focusOnLoad]="loadButtonHadFocus()" />
  } @placeholder (minimum 500ms) {
    <!-- One root element: "on viewport" without a reference observes it. -->
    <div>
      <p>The chart's code has not been downloaded yet.</p>
      <button
        #loadChartButton
        type="button"
        (focus)="loadButtonHadFocus.set(true)"
        (click)="loadButtonHadFocus.set(true)"
      >
        Load the chart now
      </button>
    </div>
  } @loading (after 100ms; minimum 1s) {
    <p>Downloading the chart…</p>
  } @error {
    <p role="alert">The chart's JavaScript chunk could not be downloaded.</p>
  }
`;

export const incrementalHydration = `
  <!-- NOT used in this app. Incremental hydration has been on by default since
       v22 (provideClientHydration(); withNoIncrementalHydration() opts out),
       but it only applies to @defer blocks that declare a hydrate trigger. -->
  @defer (on viewport; hydrate on viewport) {
    <app-feature-chart />
  } @placeholder {
    <div>Chart placeholder</div>
  }
  <!-- Server: renders the chart's HTML instead of the placeholder.
       Browser: shows that HTML at once and downloads + hydrates the chart
       only when it scrolls into view. Later client-side navigations use the
       regular "on viewport" trigger. -->
`;

export const deferTesting = `
  // defer/defer-demos.spec.ts
  TestBed.configureTestingModule({
    imports: [DeferViewportDemo],
    // Manual: every block stays in its placeholder until the test says otherwise.
    deferBlockBehavior: DeferBlockBehavior.Manual,
  });
  await TestBed.compileComponents(); // runs the blocks' lazy import()s up front

  const fixture = TestBed.createComponent(DeferViewportDemo);
  await fixture.whenStable();
  const [block] = await fixture.getDeferBlocks();

  await block.render(DeferBlockState.Loading);
  expect(fixture.nativeElement.textContent).toContain('downloading the chart');

  await block.render(DeferBlockState.Complete);
  expect(fixture.nativeElement.querySelector('svg[role="img"]')).not.toBeNull();
`;

/** Rows for the deferred cheat sheet preview (defer/cheat-sheet-preview.ts). */
export const cheatSheetPreviewRows: readonly { readonly then: string; readonly now: string }[] = [
  { then: '*ngIf="ok; else other"', now: '@if (ok) { … } @else { … }' },
  { then: '*ngFor="let x of xs; trackBy: byId"', now: '@for (x of xs; track x.id) { … } @empty { … }' },
  { then: '[ngSwitch] + *ngSwitchCase', now: '@switch / @case / @default' },
  { then: '*ngIf="value$ | async as value"', now: '@let value = value$ | async;' },
  { then: "loadChildren: './a/a.module#AModule'", now: 'loadComponent: () => import(…), and @defer' },
];
