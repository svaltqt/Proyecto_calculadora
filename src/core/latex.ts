import { variableLatex } from '@/core/variables';

/** 0.5 → 0.5, 1e-7 → 1 \times 10^{-7}. */
export function latexNumber(x: number): string {
  const text = String(x);
  const match = text.match(/^(-?[\d.]+)e([+-]\d+)$/);
  return match ? `${match[1]} \\times 10^{${Number(match[2])}}` : text;
}

/**
 * One equation for an `aligned` block: 4x - y + z &= 7.
 * Terms with coefficient 0 are left out, ±1 is written as ±x, and a missing
 * coefficient (null) is shown as an empty box so the preview stays live.
 */
export function equationLatex(
  coefficients: (number | null)[],
  rhs: number | null,
  names: string[],
): string {
  const terms: { negative: boolean; body: string }[] = [];
  coefficients.forEach((c, j) => {
    if (c === 0) return;
    const variable = variableLatex(names[j]);
    if (c === null) {
      terms.push({ negative: false, body: `\\square\\, ${variable}` });
      return;
    }
    const abs = Math.abs(c);
    const coefficient = abs === 1 ? '' : `${latexNumber(abs)}\\, `;
    terms.push({ negative: c < 0, body: `${coefficient}${variable}` });
  });

  const lhs =
    terms.length === 0
      ? '0'
      : terms
          .map(({ negative, body }, i) => {
            if (i === 0) return negative ? `-${body}` : body;
            return negative ? ` - ${body}` : ` + ${body}`;
          })
          .join('');
  return `${lhs} &= ${rhs === null ? '\\square' : latexNumber(rhs)}`;
}

export function systemLatex(
  rows: (number | null)[][],
  b: (number | null)[],
  names: string[],
): string {
  const lines = rows.map((row, i) => equationLatex(row, b[i], names));
  return `\\begin{aligned}${lines.join(' \\\\ ')}\\end{aligned}`;
}
