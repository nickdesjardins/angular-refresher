/**
 * Removes the common leading indentation from a multi-line string and trims blank first/last lines.
 *
 * Code samples in this app are written as indented template literals inside `*.snippets.ts` files
 * (never inside HTML templates, where `@`, `{` and `}` would be parsed as Angular syntax). `dedent`
 * lets those literals stay nicely indented in the source while rendering flush-left on screen.
 *
 * @example
 * dedent(`
 *     const a = 1;
 *       const b = 2;
 * `) // => 'const a = 1;\n  const b = 2;'
 */
export function dedent(text: string): string {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\t/g, '  ').split('\n');

  while (lines.length > 0 && lines[0].trim() === '') {
    lines.shift();
  }
  while (lines.length > 0 && lines[lines.length - 1].trim() === '') {
    lines.pop();
  }

  const indents = lines
    .filter((line) => line.trim() !== '')
    .map((line) => line.length - line.trimStart().length);
  const common = indents.length > 0 ? Math.min(...indents) : 0;

  return lines.map((line) => line.slice(common).trimEnd()).join('\n');
}
