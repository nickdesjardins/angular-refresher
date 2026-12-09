import { TestBed } from '@angular/core/testing';
import { describeError } from './caught-error';
import { injectCounter, RootCounter, ScopedCounter } from './counters';
import { InjectionContextLab } from './injection-context-lab';

function buttonByText(root: HTMLElement, text: string): HTMLButtonElement {
  const button = Array.from(root.querySelectorAll('button')).find((candidate) =>
    candidate.textContent?.includes(text),
  );
  if (!button) {
    throw new Error(`No button containing "${text}"`);
  }
  return button;
}

describe('InjectionContextLab', () => {
  async function setup() {
    const fixture = TestBed.createComponent(InjectionContextLab);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    const status = () => el.querySelector('[role="status"]')?.textContent ?? '';
    return { fixture, el, status };
  }

  it('starts with no attempt in a live region', async () => {
    const { status } = await setup();
    expect(status()).toContain('No attempt yet.');
  });

  it('catches NG0203 when inject() runs inside a click handler', async () => {
    const { fixture, el, status } = await setup();

    buttonByText(el, 'inject(RootCounter) in a click handler').click();
    await fixture.whenStable();

    expect(status()).toContain('Attempt 1');
    expect(status()).toContain('threw NG0203');
    // Development builds (like this test) keep the full message, which names the token.
    expect(status()).toContain('RootCounter');
    expect(status()).toContain('must be called from an injection context');
  });

  it('reports the helper name when an inject helper is called outside a context', async () => {
    const { fixture, el, status } = await setup();

    buttonByText(el, 'injectCounter() in a click handler').click();
    await fixture.whenStable();

    expect(status()).toContain('threw NG0203');
    expect(status()).toContain('injectCounter() can only be used within an injection context');
  });

  it('succeeds when the helper runs inside runInInjectionContext()', async () => {
    const { fixture, el, status } = await setup();

    buttonByText(el, 'Same helper inside runInInjectionContext()').click();
    await fixture.whenStable();

    expect(status()).toContain('no error');
    expect(status()).toContain(`RootCounter #${TestBed.inject(RootCounter).id}`);
  });
});

describe('injectCounter()', () => {
  it('falls back to the root counter when no ScopedCounter is provided', () => {
    const counter = TestBed.runInInjectionContext(() => injectCounter());
    expect(counter).toBe(TestBed.inject(RootCounter));
  });

  it('prefers a ScopedCounter when one is provided', () => {
    TestBed.configureTestingModule({ providers: [ScopedCounter] });
    const counter = TestBed.runInInjectionContext(() => injectCounter());
    expect(counter).toBeInstanceOf(ScopedCounter);
  });

  it('is not auto-provided: ScopedCounter only exists where a providers array lists it', () => {
    expect(TestBed.inject(ScopedCounter, null)).toBeNull();
  });
});

describe('describeError()', () => {
  it('extracts the Angular error code from a development message', () => {
    expect(describeError(new Error('NG0201: No provider found for `X`.'))).toEqual({
      code: 'NG0201',
      message: 'NG0201: No provider found for `X`.',
      messageStripped: false,
    });
  });

  it('flags production messages that contain only the code', () => {
    expect(describeError(new Error('NG0203')).messageStripped).toBe(true);
  });

  it('handles values that are not Error objects', () => {
    expect(describeError('boom')).toEqual({ code: null, message: 'boom', messageStripped: false });
  });
});
