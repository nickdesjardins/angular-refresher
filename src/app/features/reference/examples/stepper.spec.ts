import { Component, signal, twoWayBinding } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Stepper } from './stepper';

/** A tiny host, so the test uses [(value)] exactly like a real parent template. */
@Component({
  imports: [Stepper],
  template: '<app-stepper [(value)]="guests" [max]="3" label="guests" />',
})
class StepperHost {
  readonly guests = signal(2);
}

describe('Stepper', () => {
  it('syncs [(value)] in both directions', async () => {
    const fixture = TestBed.createComponent(StepperHost);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const [decrease, increase] = Array.from(el.querySelectorAll('button'));

    increase.click(); // child to parent
    await fixture.whenStable();
    expect(fixture.componentInstance.guests()).toBe(3);
    expect(increase.disabled).toBe(true); // max reached

    fixture.componentInstance.guests.set(0); // parent to child
    await fixture.whenStable();
    expect(el.querySelector('output')?.textContent).toContain('0');
    expect(decrease.disabled).toBe(true);
  });

  it('also works without a host, through twoWayBinding()', async () => {
    const guests = signal(5);
    const fixture = TestBed.createComponent(Stepper, {
      bindings: [twoWayBinding('value', guests)],
    });
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement).querySelectorAll('button')[0].click();
    await fixture.whenStable();

    expect(guests()).toBe(4);
  });
});
