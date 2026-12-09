import { ViewportScroller } from '@angular/common';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { DiLab } from './di-lab';

const SECTION_IDS = [
  'inject',
  'hierarchy',
  'view-providers',
  'modifiers',
  'environment',
  'tokens',
  'encapsulation',
  'theming',
  'bindings',
  'host',
];

function buttonByText(root: Element, text: string): HTMLButtonElement {
  const button = Array.from(root.querySelectorAll('button')).find((candidate) =>
    candidate.textContent?.includes(text),
  );
  if (!button) {
    throw new Error(`No button containing "${text}"`);
  }
  return button;
}

describe('DiLab page', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [DiLab],
      // The table of contents uses routerLink; the route lets a clicked link navigate to /di#x.
      providers: [provideRouter([{ path: 'di', children: [] }])],
      // jsdom has no IntersectionObserver, so @defer (on viewport) is driven by hand.
      deferBlockBehavior: DeferBlockBehavior.Manual,
    });
    await TestBed.compileComponents();
  });

  async function render() {
    const fixture = TestBed.createComponent(DiLab);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    return { fixture, el };
  }

  it('renders one h1, every section, and a table of contents that links to each section', async () => {
    const { el } = await render();

    expect(el.querySelectorAll('h1').length).toBe(1);
    const ids = Array.from(el.querySelectorAll('section[id]')).map((section) => section.id);
    expect(ids).toEqual(SECTION_IDS);
    const hrefs = Array.from(el.querySelectorAll('nav[aria-label="On this page"] a')).map((link) =>
      link.getAttribute('href'),
    );
    expect(hrefs).toEqual(SECTION_IDS.map((id) => `/di#${id}`));
  });

  it('lets anchor scrolling move focus into a linked section', async () => {
    const { el } = await render();
    const section = el.querySelector<HTMLElement>('section#tokens');
    // DemoSection gives linkable sections tabindex="-1": focusable from script, not a Tab stop.
    expect(section?.getAttribute('tabindex')).toBe('-1');

    // In the app, withInMemoryScrolling({ anchorScrolling: 'enabled' }) makes the router call
    // scrollToAnchor() after the navigation. TestBed never starts that router scroller, so the
    // test calls it directly. jsdom cannot scroll, so window.scrollTo is stubbed.
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    try {
      TestBed.inject(ViewportScroller).scrollToAnchor('tokens');
      expect(document.activeElement).toBe(section);
    } finally {
      scrollTo.mockRestore();
    }
  });

  it('never skips a heading level', async () => {
    const { el } = await render();
    const levels = Array.from(el.querySelectorAll('h1, h2, h3, h4, h5, h6')).map((heading) =>
      Number(heading.tagName.slice(1)),
    );

    expect(levels[0]).toBe(1);
    levels.slice(1).forEach((level, index) => {
      expect(level).toBeLessThanOrEqual(levels[index] + 1);
    });
  });

  it('renders the Shadow DOM card only when its @defer block loads, into a real shadow root', async () => {
    const { fixture, el } = await render();
    expect(el.querySelector('app-shadow-scope-card')).toBeNull();
    expect(el.textContent).toContain('The Shadow DOM card is created in your browser');

    const [shadowBlock] = await fixture.getDeferBlocks();
    await shadowBlock.render(DeferBlockState.Complete);

    const card = el.querySelector('app-shadow-scope-card');
    expect(card?.shadowRoot?.textContent).toContain('Inside a shadow root');
    // Its content is not part of the light DOM, so page-level selectors cannot reach it.
    expect(card?.querySelector('.title')).toBeNull();
  });

  it('shows different emulated-encapsulation attributes for two components with the same class', async () => {
    const { fixture, el } = await render();

    buttonByText(el, 'Reveal the generated attributes').click();
    await fixture.whenStable();

    const rows = Array.from(el.querySelectorAll('app-emulated-demo tbody tr')).map((row) =>
      Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim() ?? ''),
    );
    expect(rows.length).toBe(2);
    const [[hostA, contentA], [hostB, contentB]] = rows;
    expect(hostA).toMatch(/^_nghost-/);
    expect(contentA).toMatch(/^_ngcontent-/);
    expect(hostB).toMatch(/^_nghost-/);
    expect(contentA).not.toBe(contentB);
    expect(el.querySelector('app-scope-card-a .card')?.hasAttribute(contentA)).toBe(true);
  });

  it('adds a ViewEncapsulation.None stylesheet to the document and removes it on destroy', async () => {
    const { fixture, el } = await render();
    const noneRuleInHead = () =>
      Array.from(document.head.querySelectorAll('style')).some((style) =>
        style.textContent?.includes('.di-none-demo__badge'),
      );
    const toggle = buttonByText(el, 'Keep NoneDemo on the page');

    expect(noneRuleInHead()).toBe(true);
    expect(toggle.getAttribute('aria-pressed')).toBe('true');

    toggle.click();
    await fixture.whenStable();
    expect(el.querySelector('app-none-demo')).toBeNull();
    expect(noneRuleInHead()).toBe(false);
    expect(toggle.getAttribute('aria-pressed')).toBe('false');

    toggle.click();
    await fixture.whenStable();
    expect(noneRuleInHead()).toBe(true);
  });

  it('merges static, [class.x] and [class] object classes and binds [style.width.%]', async () => {
    const { fixture, el } = await render();
    const playground = el.querySelector('app-binding-playground')!;

    buttonByText(playground, 'Highlight').click();
    buttonByText(playground, '25%').click();
    await fixture.whenStable();
    buttonByText(playground, "Read the track's rendered class attribute").click();
    await fixture.whenStable();

    const rendered = playground.querySelector('[role="status"]')?.textContent ?? '';
    expect(rendered).toContain('track');
    expect(rendered).toContain('is-highlighted');
    expect(rendered).toContain('rounded-full');
    expect(playground.querySelector<HTMLElement>('.bar')?.style.width).toBe('25%');
  });

  it('themes the preview through custom properties and a class on its host element', async () => {
    const { fixture, el } = await render();
    const demo = el.querySelector('app-theming-demo')!;
    const preview = demo.querySelector<HTMLElement>('app-theme-preview')!;

    buttonByText(demo, 'Teal').click();
    buttonByText(demo, 'Put the "active" class on the host').click();
    await fixture.whenStable();

    expect(preview.style.getPropertyValue('--accent')).toBe('#0f766e');
    expect(preview.classList).toContain('active');
  });
});
