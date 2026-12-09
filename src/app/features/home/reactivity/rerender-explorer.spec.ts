import { TestBed } from '@angular/core/testing';
import { RerenderExplorer } from './rerender-explorer';
import { RERENDER_TRIGGERS } from './rerender-triggers';

describe('RerenderExplorer', () => {
  async function setup() {
    const fixture = TestBed.createComponent(RerenderExplorer);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const buttons = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]'));
    /** The button of a trigger, found by its label (backticks are rendered as <code>, not as text). */
    const buttonFor = (id: string) => {
      const label = RERENDER_TRIGGERS.find((trigger) => trigger.id === id)?.label.replaceAll('`', '') ?? '';
      return buttons().find((button) => button.textContent?.replace(/\s+/g, ' ').includes(label));
    };
    const panel = () => el.querySelector<HTMLElement>(`#${buttons()[0].getAttribute('aria-controls')}`);
    return { fixture, buttons, buttonFor, panel };
  }

  it('lists every situation, with both verdicts in the accessible name', async () => {
    const { buttons, buttonFor } = await setup();

    expect(buttons().length).toBe(RERENDER_TRIGGERS.length);
    expect(buttonFor('timeout-field')?.textContent?.replace(/\s+/g, ' ')).toContain(
      '(Older Angular: Re-renders; Angular 22: No re-render)',
    );
  });

  it('selecting a situation moves aria-pressed and updates the comparison panel', async () => {
    const { fixture, buttons, buttonFor, panel } = await setup();
    expect(panel()?.textContent).toContain('Instead:'); // the initial pick is a "no" case

    const asyncPipe = buttonFor('async-pipe');
    asyncPipe?.click();
    await fixture.whenStable();

    expect(buttons().filter((button) => button.getAttribute('aria-pressed') === 'true')).toEqual([asyncPipe]);
    expect(panel()?.querySelector('h4')?.textContent).toContain('async pipe emits');
    expect(panel()?.textContent).toContain('The pipe still calls markForCheck()');
    expect(panel()?.textContent).not.toContain('Instead:');
  });

  it('suggests a fix for every case that no longer re-renders', () => {
    for (const trigger of RERENDER_TRIGGERS) {
      expect(Boolean(trigger.fix), trigger.id).toBe(trigger.now.verdict === 'no');
    }
  });
});
