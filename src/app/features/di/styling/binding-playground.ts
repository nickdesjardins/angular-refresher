import { Component, computed, ElementRef, signal, viewChild } from '@angular/core';
import { uniqueId } from '../../../shared/utils/unique-id';

const WIDTHS = [25, 50, 75, 100] as const;
const STRIPES = [
  { name: 'Slate', value: '#334155' },
  { name: 'Violet', value: '#6d28d9' },
  { name: 'Teal', value: '#0f766e' },
] as const;

/**
 * Every binding that replaced the class/style directives of older Angular code, on one element:
 *   static class + [class.x] + [class]="object" are MERGED by Angular (Ivy). Before Ivy, a
 *   [class] binding set the element's className and wiped out the static classes.
 */
@Component({
  selector: 'app-binding-playground',
  template: `
    <div class="panel">
      <h3 class="text-lg font-semibold text-slate-900">Live: class and style bindings</h3>

      <div class="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          class="btn px-3 py-1.5"
          [class.btn-primary]="highlighted()"
          [class.btn-secondary]="!highlighted()"
          [attr.aria-pressed]="highlighted()"
          (click)="highlighted.set(!highlighted())"
        >
          Highlight
        </button>
        <button
          type="button"
          class="btn px-3 py-1.5"
          [class.btn-primary]="pill()"
          [class.btn-secondary]="!pill()"
          [attr.aria-pressed]="pill()"
          (click)="pill.set(!pill())"
        >
          Pill shape
        </button>
        <button
          type="button"
          class="btn px-3 py-1.5"
          [class.btn-primary]="raised()"
          [class.btn-secondary]="!raised()"
          [attr.aria-pressed]="raised()"
          (click)="raised.set(!raised())"
        >
          Shadow
        </button>
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2" role="group" [attr.aria-labelledby]="widthLabelId">
        <span class="text-sm font-medium text-slate-800" [id]="widthLabelId">Width:</span>
        @for (option of widths; track option) {
          <button
            type="button"
            class="btn px-3 py-1.5"
            [class.btn-primary]="width() === option"
            [class.btn-secondary]="width() !== option"
            [attr.aria-pressed]="width() === option"
            (click)="width.set(option)"
          >
            {{ option }}%
          </button>
        }
      </div>

      <div class="mt-3 flex flex-wrap items-center gap-2" role="group" [attr.aria-labelledby]="stripeLabelId">
        <span class="text-sm font-medium text-slate-800" [id]="stripeLabelId">Stripe color:</span>
        @for (option of stripes; track option.name) {
          <button
            type="button"
            class="btn px-3 py-1.5"
            [class.btn-primary]="stripe() === option.value"
            [class.btn-secondary]="stripe() !== option.value"
            [attr.aria-pressed]="stripe() === option.value"
            (click)="stripe.set(option.value)"
          >
            {{ option.name }}
          </button>
        }
      </div>

      <!-- Purely visual; the list below spells out the same state as text. -->
      <div
        #track
        aria-hidden="true"
        class="track mt-5"
        [class.is-highlighted]="highlighted()"
        [class]="shapeClasses()"
        [style.--stripe-color]="stripe()"
      >
        <div class="bar" [style.width.%]="width()"></div>
      </div>
      <p class="mt-2 text-sm" [class]="captionClass()">{{ caption() }}</p>

      <dl class="mt-4 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt class="font-mono text-xs leading-5 text-slate-700">[class.is-highlighted]</dt>
        <dd class="font-mono text-slate-900">{{ highlighted() }}</dd>
        <dt class="font-mono text-xs leading-5 text-slate-700">[class] (object)</dt>
        <dd class="font-mono wrap-break-word text-slate-900">{{ shapeClassesText() }}</dd>
        <dt class="font-mono text-xs leading-5 text-slate-700">[style.width.%]</dt>
        <dd class="font-mono text-slate-900">{{ width() }}</dd>
        <dt class="font-mono text-xs leading-5 text-slate-700">[style.--stripe-color]</dt>
        <dd class="font-mono text-slate-900">{{ stripe() }}</dd>
        <dt class="font-mono text-xs leading-5 text-slate-700">[class] (string), on the caption</dt>
        <dd class="font-mono text-slate-900">'{{ captionClass() }}'</dd>
      </dl>

      <button type="button" class="btn btn-secondary mt-4" (click)="readClassAttribute()">
        Read the track's rendered class attribute
      </button>
      <p class="mt-2 font-mono text-sm wrap-break-word text-slate-800" role="status">{{ renderedClass() }}</p>
    </div>
  `,
  styles: `
    .track {
      height: 1.5rem;
      overflow: hidden;
      border: 1px solid #64748b;
      background: #f1f5f9;
      transition: box-shadow 150ms ease;
    }

    .bar {
      height: 100%;
      background-color: var(--stripe-color, #334155);
      background-image: repeating-linear-gradient(
        135deg,
        transparent 0 0.5rem,
        rgb(255 255 255 / 0.25) 0.5rem 1rem
      );
      transition: width 200ms ease;
    }

    .is-highlighted {
      outline: 3px solid #b45309;
      outline-offset: 3px;
    }
  `,
  host: { class: 'block' },
})
export class BindingPlayground {
  protected readonly widths = WIDTHS;
  protected readonly stripes = STRIPES;

  protected readonly highlighted = signal(false);
  protected readonly pill = signal(true);
  protected readonly raised = signal(false);
  protected readonly width = signal<number>(50);
  protected readonly stripe = signal<string>(STRIPES[1].value);

  /** Object form: keys are class names, truthy values switch them on. */
  protected readonly shapeClasses = computed(() => ({
    'rounded-full': this.pill(),
    'rounded-md': !this.pill(),
    'shadow-lg': this.raised(),
  }));
  protected readonly shapeClassesText = computed(() => {
    const entries = Object.entries(this.shapeClasses()).map(([name, on]) => `'${name}': ${on}`);
    return `{ ${entries.join(', ')} }`;
  });

  /** String form: the whole value is a space-separated class list. */
  protected readonly captionClass = computed(() =>
    this.width() === 100 ? 'font-semibold text-emerald-800' : 'text-slate-700',
  );
  protected readonly caption = computed(() =>
    this.width() === 100
      ? 'Full width: the caption\'s [class] string binding swapped its classes.'
      : `Bar width: ${this.width()}%`,
  );

  protected readonly widthLabelId = uniqueId('binding-width-label');
  protected readonly stripeLabelId = uniqueId('binding-stripe-label');

  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');
  protected readonly renderedClass = signal('');

  /** Proves the merge: static, [class.x] and [class] object classes all end up on the element. */
  protected readClassAttribute(): void {
    this.renderedClass.set(`class="${this.track().nativeElement.getAttribute('class') ?? ''}"`);
  }
}
