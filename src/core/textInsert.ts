export interface Snippet {
  before: string;
  /** Closing part, e.g. ")" for "sin(". */
  after?: string;
}

export interface Insertion {
  text: string;
  /** Where the caret goes after inserting. */
  caret: number;
}

/**
 * Inserts a snippet over the selection [start, end). Plain text replaces the
 * selection. A snippet with a closing part wraps it instead: with nothing
 * selected the caret lands inside ("sin(|)"); with "x + 1" selected it
 * becomes "sin(x + 1)|".
 */
export function insertSnippet(
  text: string,
  start: number,
  end: number,
  { before, after = '' }: Snippet,
): Insertion {
  const head = text.slice(0, start);
  const tail = text.slice(end);
  // Plain text replaces the selection, as typing would.
  if (after === '') {
    return { text: head + before + tail, caret: start + before.length };
  }
  const selected = text.slice(start, end);
  const caret =
    selected === ''
      ? start + before.length
      : start + before.length + selected.length + after.length;
  return { text: head + before + selected + after + tail, caret };
}

/** The "**" shortcut: every "**" becomes "^", keeping the caret in place. */
export function replaceDoubleStar(text: string, caret: number): Insertion {
  const shift = text.slice(0, caret).split('**').length - 1;
  return { text: text.replaceAll('**', '^'), caret: caret - shift };
}
