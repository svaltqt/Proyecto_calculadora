import katex from 'katex';
import 'katex/dist/katex.min.css';
import { useLayoutEffect, useRef } from 'react';

interface TexProps {
  math: string;
  display?: boolean;
  className?: string;
}

/** Renders a LaTeX string with KaTeX. Invalid LaTeX is shown in red instead of throwing. */
export function Tex({ math, display = false, className }: TexProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (ref.current) {
      katex.render(math, ref.current, {
        displayMode: display,
        throwOnError: false,
      });
    }
  }, [math, display]);

  return <span ref={ref} className={className} />;
}
