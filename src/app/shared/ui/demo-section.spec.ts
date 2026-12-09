import { ViewportScroller } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { DemoSection } from './demo-section';

describe('DemoSection', () => {
  async function render(inputs: Record<string, string>) {
    const fixture = TestBed.createComponent(DemoSection);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await fixture.whenStable();
    const section = (fixture.nativeElement as HTMLElement).querySelector('section')!;
    return { section };
  }

  it('is a section named by its own h2, with the summary underneath', async () => {
    const { section } = await render({ heading: 'computed() is lazy', summary: 'One sentence.' });
    const h2 = section.querySelector('h2')!;

    expect(h2.textContent?.trim()).toBe('computed() is lazy');
    expect(section.getAttribute('aria-labelledby')).toBe(h2.id);
    expect(section.querySelector('p')?.textContent).toBe('One sentence.');
  });

  it('has no id and is not focusable when it is not meant to be linked to', async () => {
    const { section } = await render({ heading: 'Plain' });

    expect(section.hasAttribute('id')).toBe(false);
    expect(section.hasAttribute('tabindex')).toBe(false);
  });

  it('with a sectionId, can be linked to and receives focus from anchor scrolling', async () => {
    const { section } = await render({ heading: 'Linked', sectionId: 'computed' });

    expect(section.id).toBe('computed');
    // Focusable from script only: tabindex -1 does not add a Tab stop.
    expect(section.getAttribute('tabindex')).toBe('-1');

    // What the router does after navigating to #computed (jsdom cannot scroll, so scrollTo is stubbed).
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    try {
      TestBed.inject(ViewportScroller).scrollToAnchor('computed');
      expect(document.activeElement).toBe(section);
    } finally {
      scrollTo.mockRestore();
    }
  });
});
