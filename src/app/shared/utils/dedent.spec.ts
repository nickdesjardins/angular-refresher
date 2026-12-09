import { dedent } from './dedent';

describe('dedent', () => {
  it('removes the indentation shared by all lines and keeps relative indentation', () => {
    const input = `
        const total = computed(() =>
          items().reduce((sum, item) => sum + item.price, 0),
        );
    `;
    expect(dedent(input)).toBe(
      'const total = computed(() =>\n  items().reduce((sum, item) => sum + item.price, 0),\n);',
    );
  });

  it('ignores blank lines when measuring indentation', () => {
    expect(dedent('\n    a\n\n      b\n')).toBe('a\n\n  b');
  });

  it('normalises Windows line endings and tabs', () => {
    expect(dedent('\r\n\tx\r\n\t\ty\r\n')).toBe('x\n  y');
  });

  it('returns an empty string for blank input', () => {
    expect(dedent('   \n  \n')).toBe('');
  });
});
