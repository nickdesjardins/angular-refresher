import { Directive, model } from '@angular/core';

/**
 * Turns any element into an accessible toggle button, entirely through host bindings.
 *
 * The `host` object replaces the HostBinding/HostListener decorators: static attributes,
 * `[property]` bindings and `(event)` listeners on the element the directive is placed on.
 *
 * A native <button> already handles focus and Enter/Space for free and should be the first choice.
 * This directive targets non-button elements to show keyboard listeners in `host`; that is also
 * why it must add role, tabindex and the key handling itself (the WAI-ARIA button pattern).
 */
@Directive({
  selector: '[appToggleChip]',
  host: {
    role: 'button',
    tabindex: '0',
    class: 'toggle-chip',
    '[class.is-active]': 'pressed()',
    '[attr.aria-pressed]': 'pressed()',
    '(click)': 'toggle()',
    '(keydown.enter)': 'onActivationKey($event)',
    '(keydown.space)': 'onActivationKey($event)',
  },
})
export class ToggleChip {
  /** Two-way bindable: `<span appToggleChip [(pressed)]="bold">`. */
  readonly pressed = model(false);

  toggle(): void {
    this.pressed.update((value) => !value);
  }

  protected onActivationKey(event: Event): void {
    // Stop Space from scrolling the page; ignore auto-repeat while a key is held down.
    event.preventDefault();
    if (event instanceof KeyboardEvent && event.repeat) {
      return;
    }
    this.toggle();
  }
}
