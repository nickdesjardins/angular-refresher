import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UntrackedDemo } from './untracked-demo';

describe('UntrackedDemo', () => {
  let fixture: ComponentFixture<UntrackedDemo>;
  let el: HTMLElement;

  const results = () => Array.from(el.querySelectorAll('dd')).map((dd) => dd.textContent?.trim());
  const type = async (label: string, value: string) => {
    const labelEl = Array.from(el.querySelectorAll('label')).find((candidate) =>
      candidate.textContent?.includes(label),
    );
    const input = el.querySelector<HTMLInputElement>(`[id="${labelEl?.htmlFor}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(UntrackedDemo);
    el = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('does not re-run the untracked computed when only the untracked signal changes', async () => {
    expect(results()).toEqual(['Hello, Ada!', 'Hello, Ada!']);

    await type('Name', 'Grace');
    expect(results()).toEqual(['Hello, Grace!', 'Hello, Ada!']);
  });

  it('picks up the latest untracked value when a tracked dependency changes', async () => {
    await type('Name', 'Grace');
    await type('Greeting', 'Hi');

    expect(results()).toEqual(['Hi, Grace!', 'Hi, Grace!']);
  });
});
