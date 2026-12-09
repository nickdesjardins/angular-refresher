import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ToggleChip } from './toggle-chip';

/** A host component, so the test exercises [(pressed)] exactly like real templates do. */
@Component({
  imports: [ToggleChip],
  template: `<span appToggleChip [(pressed)]="bold">Bold</span>`,
})
class ChipHost {
  readonly bold = signal(false);
}

describe('ToggleChip (host bindings and host listeners)', () => {
  async function setup() {
    const fixture = TestBed.createComponent(ChipHost);
    await fixture.whenStable();
    const chip: HTMLElement = fixture.nativeElement.querySelector('[appToggleChip]');
    const press = async (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
      chip.dispatchEvent(event);
      await fixture.whenStable();
      return event;
    };
    return { fixture, chip, press };
  }

  it('adds the static button semantics from the host object', async () => {
    const { chip } = await setup();

    expect(chip.getAttribute('role')).toBe('button');
    expect(chip.getAttribute('tabindex')).toBe('0');
    expect(chip.classList).toContain('toggle-chip');
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    expect(chip.classList).not.toContain('is-active');
  });

  it('toggles the class, aria-pressed and the two-way bound signal on click', async () => {
    const { fixture, chip } = await setup();

    chip.click();
    await fixture.whenStable();

    expect(chip.getAttribute('aria-pressed')).toBe('true');
    expect(chip.classList).toContain('is-active');
    expect(fixture.componentInstance.bold()).toBe(true);
  });

  it('toggles with Enter and Space, and stops Space from scrolling the page', async () => {
    const { fixture, chip, press } = await setup();

    await press('Enter');
    expect(chip.getAttribute('aria-pressed')).toBe('true');

    const space = await press(' ');
    expect(space.defaultPrevented).toBe(true);
    expect(chip.getAttribute('aria-pressed')).toBe('false');
    expect(fixture.componentInstance.bold()).toBe(false);
  });

  it('ignores auto-repeated key presses and unrelated keys', async () => {
    const { chip, press } = await setup();

    await press('Enter', { repeat: true });
    await press('a');

    expect(chip.getAttribute('aria-pressed')).toBe('false');
  });

  it('reflects changes made by the parent through the model', async () => {
    const { fixture, chip } = await setup();

    fixture.componentInstance.bold.set(true);
    await fixture.whenStable();

    expect(chip.classList).toContain('is-active');
  });
});
