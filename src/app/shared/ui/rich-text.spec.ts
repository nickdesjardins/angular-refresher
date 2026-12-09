import { TestBed } from '@angular/core/testing';
import { RichText, splitInlineCode } from './rich-text';

describe('splitInlineCode()', () => {
  it('turns each backtick pair into a code segment', () => {
    expect(splitInlineCode('Call `inject()` in a `constructor`.')).toEqual([
      { text: 'Call ', code: false },
      { text: 'inject()', code: true },
      { text: ' in a ', code: false },
      { text: 'constructor', code: true },
      { text: '.', code: false },
    ]);
  });

  it('leaves text without backticks as one plain segment', () => {
    expect(splitInlineCode('No code here')).toEqual([{ text: 'No code here', code: false }]);
  });
});

describe('RichText', () => {
  it('renders <code> for code segments, adds no stray spaces and never interprets markup', async () => {
    const fixture = TestBed.createComponent(RichText);
    fixture.componentRef.setInput('text', 'Use `<b>signal()</b>` not <i>a field</i>.');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('code')?.textContent).toBe('<b>signal()</b>');
    expect(el.querySelector('b, i')).toBeNull();
    expect(el.textContent).toBe('Use <b>signal()</b> not <i>a field</i>.');
  });
});
