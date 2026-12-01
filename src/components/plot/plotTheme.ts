import { useEffect, useState } from 'react';

export interface PlotTheme {
  ink: string;
  muted: string;
  grid: string;
  surface: string;
  paper: string;
  font: string;
}

/** Reads the colors of the current light or dark theme from the CSS tokens. */
function readTheme(): PlotTheme {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) =>
    style.getPropertyValue(name).trim() || fallback;
  return {
    ink: token('--color-ink', '#18222f'),
    muted: token('--color-muted', '#5a6676'),
    grid: token('--color-grid', '#d3deea'),
    surface: token('--color-surface', '#ffffff'),
    paper: token('--color-paper', '#f5f8fb'),
    font: token('--font-sans', 'system-ui, sans-serif'),
  };
}

/** Plot colors that follow the system light/dark preference. */
export function usePlotTheme(): PlotTheme {
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const update = () => setTheme(readTheme());
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return theme;
}
