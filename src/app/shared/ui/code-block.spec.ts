import { TestBed } from '@angular/core/testing';
import { CodeBlock } from './code-block';

describe('CodeBlock', () => {
  it('renders the caption, language and dedented code', async () => {
    const fixture = TestBed.createComponent(CodeBlock);
    // setInput() is how tests (and dynamically created components) set signal inputs.
    fixture.componentRef.setInput('code', '\n      const a = 1;\n        const b = 2;\n    ');
    fixture.componentRef.setInput('caption', 'demo.ts');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('figcaption')?.textContent).toContain('demo.ts');
    expect(el.querySelector('code')?.textContent).toBe('const a = 1;\n  const b = 2;');
    expect(el.querySelector('pre')?.getAttribute('tabindex')).toBe('0');
  });

  it('reports a failed copy when the clipboard write is rejected', async () => {
    const fixture = TestBed.createComponent(CodeBlock);
    fixture.componentRef.setInput('code', 'x');
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    try {
      el.querySelector('button')?.click();
      await vi.waitFor(() => expect(el.querySelector('button')?.textContent).toContain('Copy failed'));
      expect(writeText).toHaveBeenCalledWith('x');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
