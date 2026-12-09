import { afterNextRender, Component, DOCUMENT, ElementRef, inject, input, viewChild } from '@angular/core';
import { ActivityLog } from '../../../core/activity-log/activity-log';
import { ANGULAR_FEATURES } from '../../../core/http/fake-data';
import { uniqueId } from '../../../shared/utils/unique-id';

interface VersionBar {
  readonly version: number;
  readonly count: number;
  /** Feature names, comma-separated, for the data table. */
  readonly names: string;
  readonly x: number;
  readonly y: number;
  readonly height: number;
}

const FIRST_VERSION = 14;
const LAST_VERSION = 22;
const WIDTH = 560;
const HEIGHT = 240;
const PAD_TOP = 28;
const PAD_BOTTOM = 32;
const PAD_X = 12;
const SLOT = (WIDTH - 2 * PAD_X) / (LAST_VERSION - FIRST_VERSION + 1);
const BAR_WIDTH = Math.round(SLOT * 0.6);
const BASELINE = HEIGHT - PAD_BOTTOM;

/** Counts the catalogue's features per major version and lays out one bar per version. */
function buildBars(): readonly VersionBar[] {
  const perVersion = [];
  for (let version = FIRST_VERSION; version <= LAST_VERSION; version++) {
    const names = ANGULAR_FEATURES.filter((f) => f.introduced === version).map((f) => f.name);
    perVersion.push({ version, count: names.length, names: names.join(', ') });
  }
  const max = Math.max(...perVersion.map((v) => v.count));
  const scale = (BASELINE - PAD_TOP) / max;
  return perVersion.map((v, i) => {
    const height = Math.round(v.count * scale);
    return {
      ...v,
      x: Math.round(PAD_X + i * SLOT + (SLOT - BAR_WIDTH) / 2),
      y: BASELINE - height,
      height,
    };
  });
}

/** One-sentence text alternative, derived from the same data as the bars. */
function describe(bars: readonly VersionBar[]): string {
  const max = Math.max(...bars.map((b) => b.count));
  const peaks = bars.filter((b) => b.count === max).map((b) => `v${b.version}`);
  const total = bars.reduce((sum, b) => sum + b.count, 0);
  return (
    `Bar chart of ${total} features introduced between v${FIRST_VERSION} and v${LAST_VERSION}. ` +
    `${peaks.join(' and ')} introduced the most (${max} each in this catalogue).`
  );
}

/**
 * The "heavy" component behind `@defer (on viewport; on interaction(...))`.
 *
 * It is imported ONLY by defer-viewport-demo.ts and used ONLY inside that file's @defer block, so
 * the compiler turns the import into a dynamic `import()` and the bundler gives this file (plus
 * anything only it needs) its own lazy chunk. Picture a charting library of a few hundred kB here:
 * that is the kind of dependency @defer keeps out of the initial download.
 *
 * Accessibility: the SVG is `role="img"` with a name (the heading) and a description, and the same
 * numbers are available as a real data table below it.
 */
@Component({
  selector: 'app-feature-chart',
  template: `
    <h4 #heading tabindex="-1" [id]="headingId" class="font-semibold text-slate-900">
      Features in this app's catalogue, by the Angular version that introduced them
    </h4>
    <p [id]="summaryId" class="mt-1 text-sm text-slate-700">{{ summary }}</p>

    <svg
      role="img"
      [attr.aria-labelledby]="headingId"
      [attr.aria-describedby]="summaryId"
      [attr.viewBox]="viewBox"
      class="mt-4 h-auto w-full max-w-2xl"
    >
      <line
        [attr.x1]="padX"
        [attr.x2]="width - padX"
        [attr.y1]="baseline"
        [attr.y2]="baseline"
        class="stroke-slate-500"
        stroke-width="1"
      />
      @for (bar of bars; track bar.version) {
        <rect
          class="bar fill-violet-600"
          rx="3"
          [attr.x]="bar.x"
          [attr.y]="bar.y"
          [attr.width]="barWidth"
          [attr.height]="bar.height"
        />
        <text
          class="fill-slate-800 text-xs font-semibold"
          text-anchor="middle"
          [attr.x]="bar.x + barWidth / 2"
          [attr.y]="bar.y - 6"
        >
          {{ bar.count }}
        </text>
        <text
          class="fill-slate-700 text-xs"
          text-anchor="middle"
          [attr.x]="bar.x + barWidth / 2"
          [attr.y]="baseline + 20"
        >
          v{{ bar.version }}
        </text>
      }
    </svg>

    <!-- Long API names make this table wider than a phone screen: it scrolls inside this region. -->
    <div tabindex="0" role="region" [attr.aria-labelledby]="tableCaptionId" class="mt-4 overflow-x-auto">
      <table class="w-full text-left text-sm">
        <caption [id]="tableCaptionId" class="mb-2 text-left font-medium text-slate-800">Chart data</caption>
        <thead class="border-b border-slate-300 text-slate-800">
          <tr>
            <th scope="col" class="py-1.5 pr-4 font-semibold">Version</th>
            <th scope="col" class="py-1.5 pr-4 font-semibold">Features</th>
            <th scope="col" class="py-1.5 font-semibold">Which ones</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-slate-700">
          @for (bar of bars; track bar.version) {
            <tr>
              <th scope="row" class="py-1.5 pr-4 font-mono font-medium text-slate-900">v{{ bar.version }}</th>
              <td class="py-1.5 pr-4">{{ bar.count }}</td>
              <td class="py-1.5">{{ bar.names || 'None in this catalogue' }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    /* The bars "grow" once the chunk has loaded. transform-box makes scaleY use each bar's own box. */
    .bar {
      transform-box: fill-box;
      transform-origin: bottom;
      animation: grow 700ms ease-out both;
    }
    @keyframes grow {
      from {
        transform: scaleY(0);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .bar {
        animation: none;
      }
    }
  `,
  host: { class: 'block' },
})
export class FeatureChart {
  protected readonly bars = buildBars();
  protected readonly summary = describe(this.bars);
  protected readonly width = WIDTH;
  protected readonly padX = PAD_X;
  protected readonly baseline = BASELINE;
  protected readonly barWidth = BAR_WIDTH;
  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;
  protected readonly headingId = uniqueId('feature-chart-heading');
  protected readonly summaryId = uniqueId('feature-chart-summary');
  protected readonly tableCaptionId = uniqueId('feature-chart-table');

  /**
   * True when the host's "Load the chart now" button (inside the @placeholder) was focused or
   * clicked. Only then does the chart take focus. When it loads because it scrolled into view, the
   * reader may be busy elsewhere (screen readers follow focus), so moving focus would pull them away.
   */
  readonly focusOnLoad = input(false);

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');

  constructor() {
    // The @defer block that uses this (defer-viewport-demo.ts) has no hydrate trigger, so its
    // content never renders on the server: this only ever runs in the browser.
    inject(ActivityLog).add(
      'defer',
      'FeatureChart created: its lazy chunk loaded (@defer on viewport / on interaction).',
      'success',
    );

    const document = inject(DOCUMENT);
    afterNextRender(() => {
      // Angular removed the @placeholder, focused button included, so focus fell back to <body>.
      // Continue from this chart's heading instead of the top of the page. If focus is anywhere
      // else (the user tabbed on), leave it alone.
      const active = document.activeElement;
      if (this.focusOnLoad() && (active === null || active === document.body)) {
        this.heading().nativeElement.focus({ preventScroll: true });
      }
    });
  }
}
