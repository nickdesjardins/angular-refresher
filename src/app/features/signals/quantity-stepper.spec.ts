import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuantityStepper } from './quantity-stepper';

/**
 * model() is tested through a tiny host component that uses `[(quantity)]`, exactly like a real
 * parent. Static `min="1" max="3"` attributes also exercise the numberAttribute transform.
 */
@Component({
  imports: [QuantityStepper],
  template: `<app-quantity-stepper [(quantity)]="tickets" min="1" max="3" label="Tickets" />`,
})
class StepperHost {
  readonly tickets = signal(2);
}

describe('QuantityStepper', () => {
  let fixture: ComponentFixture<StepperHost>;
  let host: StepperHost;
  let el: HTMLElement;

  const output = () => el.querySelector('output')?.textContent?.trim();
  const button = (name: 'Decrease' | 'Increase') =>
    Array.from(el.querySelectorAll('button')).find((candidate) => candidate.textContent?.includes(name));

  beforeEach(async () => {
    fixture = TestBed.createComponent(StepperHost);
    host = fixture.componentInstance;
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the parent value inside a labelled group', () => {
    const group = el.querySelector('[role="group"]');
    const labelId = group?.getAttribute('aria-labelledby') ?? '';

    expect(output()).toBe('2');
    expect(el.querySelector(`[id="${labelId}"]`)?.textContent).toContain('Tickets');
  });

  it('writes changes back to the parent signal (child → parent)', async () => {
    button('Increase')?.click();
    await fixture.whenStable();

    expect(host.tickets()).toBe(3);
    expect(output()).toBe('3');
  });

  it('follows the parent signal (parent → child)', async () => {
    host.tickets.set(1);
    await fixture.whenStable();

    expect(output()).toBe('1');
    expect(button('Decrease')?.getAttribute('aria-disabled')).toBe('true');
  });

  it('clamps at max and marks the button aria-disabled instead of disabling it', async () => {
    button('Increase')?.click();
    await fixture.whenStable();
    button('Increase')?.click();
    await fixture.whenStable();

    expect(host.tickets()).toBe(3);
    const increase = button('Increase');
    expect(increase?.getAttribute('aria-disabled')).toBe('true');
    // Still focusable: aria-disabled keeps the button in the tab order.
    expect(increase?.hasAttribute('disabled')).toBe(false);
  });

  it('clamps at min', async () => {
    button('Decrease')?.click();
    await fixture.whenStable();
    button('Decrease')?.click();
    await fixture.whenStable();

    expect(host.tickets()).toBe(1);
    expect(output()).toBe('1');
  });
});
