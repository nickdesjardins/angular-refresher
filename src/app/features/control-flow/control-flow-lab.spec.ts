import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ControlFlowLab } from './control-flow-lab';

const DEFERRED_SELECTORS = [
  'app-feature-chart',
  'app-feature-data-panel',
  'app-cheat-sheet-preview',
  'app-feedback-prompt',
  'app-discussion-widget',
];

describe('ControlFlowLab (page)', () => {
  let fixture: ComponentFixture<ControlFlowLab>;
  let el: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [ControlFlowLab],
      providers: [provideRouter([])],
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    await TestBed.compileComponents();
    fixture = TestBed.createComponent(ControlFlowLab);
    await fixture.whenStable();
    el = fixture.nativeElement;
  });

  it('has one h1, never skips a heading level, and has no empty heading', () => {
    const headings = Array.from(el.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    for (const heading of headings) {
      expect(heading.textContent?.trim(), heading.outerHTML).not.toBe('');
    }
    const levels = headings.map((h) => Number(h.tagName[1]));
    expect(levels[0]).toBe(1);
    expect(levels.filter((level) => level === 1)).toHaveLength(1);
    levels.forEach((level, i) => {
      if (i > 0) {
        expect(level, `heading #${i + 1}`).toBeLessThanOrEqual(levels[i - 1] + 1);
      }
    });
  });

  it('gives every element a unique id', () => {
    const ids = Array.from(el.querySelectorAll('[id]')).map((node) => node.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('starts every @defer block in its placeholder, which is all the prerendered HTML contains', async () => {
    // Interaction, hover, when and viewport. The timer block only exists once its demo is armed.
    expect(await fixture.getDeferBlocks()).toHaveLength(4);
    for (const selector of DEFERRED_SELECTORS) {
      expect(el.querySelector(selector), selector).toBeNull();
    }
    expect(el.querySelector('[role="log"]')?.textContent).toContain('No deferred component has been created yet.');
  });

  it('reports each deferred component in the @defer log once it is created', async () => {
    const blocks = await fixture.getDeferBlocks();
    const viewport = blocks[blocks.length - 1];
    await viewport.render(DeferBlockState.Complete);
    await fixture.whenStable();

    expect(el.querySelector('app-feature-chart')).not.toBeNull();
    expect(el.querySelector('[role="log"]')?.textContent).toContain('FeatureChart created');
  });
});
