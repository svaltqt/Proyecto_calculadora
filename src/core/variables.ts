/** x, y, z for n <= 3; x1 … xn for n > 3. */
export function variableNames(n: number): string[] {
  return n <= 3
    ? ['x', 'y', 'z'].slice(0, n)
    : Array.from({ length: n }, (_, i) => `x${i + 1}`);
}

const SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

/** Plain-text label with subscripts: x1 → x₁. */
export function variableLabel(name: string): string {
  return name.replace(/\d/g, (digit) => SUBSCRIPTS[Number(digit)]);
}

/** LaTeX for a variable: x1 → x_{1}. */
export function variableLatex(name: string): string {
  const match = name.match(/^([a-z]+)(\d+)$/);
  return match ? `${match[1]}_{${match[2]}}` : name;
}

/** "x, y o z" or "x1 a x6", for messages. */
export function describeVariables(names: string[]): string {
  if (names.length > 3) return `${names[0]} a ${names.at(-1)}`;
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} o ${names.at(-1)}`;
}
