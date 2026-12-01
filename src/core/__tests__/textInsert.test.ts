import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { insertSnippet, replaceDoubleStar } from '@/core/textInsert';

describe('insertSnippet', () => {
  it('inserts plain text at the caret', () => {
    expect(insertSnippet('2 + 1', 2, 2, { before: 'x' })).toEqual({
      text: '2 x+ 1',
      caret: 3,
    });
  });

  it('leaves the caret inside the parentheses of a function', () => {
    expect(
      insertSnippet('x + ', 4, 4, { before: 'sqrt(', after: ')' }),
    ).toEqual({
      text: 'x + sqrt()',
      caret: 9,
    });
  });

  it('wraps the selection and puts the caret after it', () => {
    expect(
      insertSnippet('x + 1', 0, 5, { before: 'abs(', after: ')' }),
    ).toEqual({
      text: 'abs(x + 1)',
      caret: 10,
    });
  });

  it('replaces the selection with plain text', () => {
    expect(insertSnippet('2a', 1, 2, { before: 'pi' })).toEqual({
      text: '2pi',
      caret: 3,
    });
  });

  it('keeps the text around the selection', () => {
    fc.assert(
      fc.property(
        fc.string(),
        fc.nat(),
        fc.nat(),
        fc.string(),
        fc.string(),
        (text, a, b, before, after) => {
          const start = Math.min(a, b) % (text.length + 1);
          const end = Math.max(start, Math.max(a, b) % (text.length + 1));
          const result = insertSnippet(text, start, end, { before, after });
          expect(result.text.startsWith(text.slice(0, start) + before)).toBe(
            true,
          );
          expect(result.text.endsWith(text.slice(end))).toBe(true);
          if (after !== '') {
            expect(result.text.endsWith(after + text.slice(end))).toBe(true);
          }
          expect(result.caret).toBeGreaterThanOrEqual(start);
          expect(result.caret).toBeLessThanOrEqual(result.text.length);
        },
      ),
    );
  });
});

describe('replaceDoubleStar', () => {
  it('turns ** into ^ and moves the caret back', () => {
    expect(replaceDoubleStar('x**', 3)).toEqual({ text: 'x^', caret: 2 });
    expect(replaceDoubleStar('x**2 + y**2', 11)).toEqual({
      text: 'x^2 + y^2',
      caret: 9,
    });
  });

  it('does not move a caret placed before the stars', () => {
    expect(replaceDoubleStar('x + y**2', 1)).toEqual({
      text: 'x + y^2',
      caret: 1,
    });
  });
});
