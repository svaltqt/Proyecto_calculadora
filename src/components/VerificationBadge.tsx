import { formatCompact } from '@/core/format';
import type { VerificationResult } from '@/core/types';

interface VerificationBadgeProps {
  result: VerificationResult;
  /** What the residual measures, e.g. '‖Ax − b‖∞'. */
  residualLabel?: string;
}

export function VerificationBadge({
  result,
  residualLabel = 'Residuo',
}: VerificationBadgeProps) {
  const { ok, residual, tolerance } = result;
  const comparison = Number.isNaN(residual)
    ? `${residualLabel} no se pudo calcular (NaN)`
    : `${residualLabel} = ${formatCompact(residual)} ${ok ? '<' : '≥'} tol = ${formatCompact(tolerance)}`;

  return (
    <p
      className={`inline-flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md border px-3 py-2 ${
        ok ? 'border-ok/40 bg-ok-soft' : 'border-bad/40 bg-bad-soft'
      }`}
    >
      <span className={`font-semibold ${ok ? 'text-ok' : 'text-bad'}`}>
        <span aria-hidden="true">{ok ? '✓ ' : '✕ '}</span>
        {ok ? 'Verificado' : 'No verificado'}
      </span>
      <span className="text-sm tabular-nums">{comparison}</span>
    </p>
  );
}
