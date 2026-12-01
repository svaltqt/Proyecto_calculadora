import { describe, expect, it } from 'vitest';
import { equationLatex, latexNumber, systemLatex } from '@/core/latex';
import {
  describeVariables,
  variableLabel,
  variableLatex,
  variableNames,
} from '@/core/variables';

describe('variables', () => {
  it('uses x, y, z up to n = 3 and x1 … xn after that', () => {
    expect(variableNames(2)).toEqual(['x', 'y']);
    expect(variableNames(3)).toEqual(['x', 'y', 'z']);
    expect(variableNames(4)).toEqual(['x1', 'x2', 'x3', 'x4']);
  });

  it('writes labels with subscripts and LaTeX', () => {
    expect(variableLabel('x12')).toBe('x₁₂');
    expect(variableLabel('y')).toBe('y');
    expect(variableLatex('x3')).toBe('x_{3}');
    expect(variableLatex('z')).toBe('z');
  });

  it('describes the allowed variables in Spanish', () => {
    expect(describeVariables(['x', 'y'])).toBe('x o y');
    expect(describeVariables(['x', 'y', 'z'])).toBe('x, y o z');
    expect(describeVariables(variableNames(6))).toBe('x1 a x6');
  });
});

describe('latexNumber', () => {
  it('writes scientific notation as a power of ten', () => {
    expect(latexNumber(0.5)).toBe('0.5');
    expect(latexNumber(1e-7)).toBe('1 \\times 10^{-7}');
    expect(latexNumber(-2.5e21)).toBe('-2.5 \\times 10^{21}');
  });
});

describe('equationLatex', () => {
  const xyz = ['x', 'y', 'z'];

  it('omits zero terms and writes ±1 as the variable alone', () => {
    expect(equationLatex([4, -1, 1], 7, xyz)).toBe('4\\, x - y + z &= 7');
    expect(equationLatex([0, 2, 0], -3, xyz)).toBe('2\\, y &= -3');
  });

  it('puts a leading minus on the first term', () => {
    expect(equationLatex([-1, 0, -2.5], 0, xyz)).toBe('-x - 2.5\\, z &= 0');
  });

  it('writes 0 when every coefficient is zero', () => {
    expect(equationLatex([0, 0, 0], 5, xyz)).toBe('0 &= 5');
  });

  it('shows missing values as a box', () => {
    expect(equationLatex([1, null, 0], null, xyz)).toBe(
      'x + \\square\\, y &= \\square',
    );
  });

  it('uses subscripts for x1 … xn', () => {
    expect(equationLatex([1, 0, 0, -3], 2, variableNames(4))).toBe(
      'x_{1} - 3\\, x_{4} &= 2',
    );
  });
});

describe('systemLatex', () => {
  it('stacks the equations in an aligned block', () => {
    expect(
      systemLatex(
        [
          [2, 1],
          [1, -3],
        ],
        [5, 1],
        ['x', 'y'],
      ),
    ).toBe(
      '\\begin{aligned}2\\, x + y &= 5 \\\\ x - 3\\, y &= 1\\end{aligned}',
    );
  });
});
