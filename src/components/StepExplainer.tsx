import { Tex } from '@/components/Tex';

interface StepExplainerProps {
  /** Formula of the current step with the numbers substituted. */
  tex: string;
  /** One or two sentences relating the plot to the formula. */
  text: string | [string] | [string, string];
  title?: string;
}

/** "¿Qué estoy viendo?": the formula of the current step and what it means. */
export function StepExplainer({
  tex,
  text,
  title = '¿Qué estoy viendo?',
}: StepExplainerProps) {
  const sentences = typeof text === 'string' ? [text] : text;
  return (
    <section
      aria-label={title}
      aria-live="polite"
      className="border-accent border-l-4 bg-surface px-4 py-3"
    >
      <h3 className="font-semibold text-accent">{title}</h3>
      <div className="formula mt-2 overflow-x-auto">
        <Tex math={tex} display />
      </div>
      <div className="mt-2 max-w-[65ch] space-y-1">
        {sentences.map((sentence) => (
          <p key={sentence}>{sentence}</p>
        ))}
      </div>
    </section>
  );
}
