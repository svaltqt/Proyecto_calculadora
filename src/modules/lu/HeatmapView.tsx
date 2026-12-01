import { formatEntry } from '@/components/MatrixView';
import type { HeatCell } from '@/visualization/lu';

interface HeatmapViewProps {
  title: string;
  cells: HeatCell[][];
  decimals: number;
}

/** Heat map of a matrix as an HTML grid: the stronger the color, the larger |value|. */
export function HeatmapView({ title, cells, decimals }: HeatmapViewProps) {
  return (
    <figure>
      <figcaption className="mb-2 font-semibold">{title}</figcaption>
      <div className="overflow-x-auto">
        <table className="border-collapse text-sm">
          <caption className="sr-only">
            {title}: el color es más intenso cuanto mayor es el valor absoluto.
          </caption>
          <tbody>
            {cells.map((row, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions, not items
              <tr key={i}>
                {row.map(({ value, intensity }, j) => (
                  <td
                    // biome-ignore lint/suspicious/noArrayIndexKey: cells are positions, not items
                    key={j}
                    className="min-w-16 border border-grid px-2 py-2 text-right font-mono tabular-nums"
                    style={{
                      backgroundColor: `color-mix(in srgb, var(--color-accent) ${Math.round(intensity * 80)}%, var(--color-surface))`,
                      color:
                        intensity > 0.55
                          ? 'var(--color-paper)'
                          : 'var(--color-ink)',
                    }}
                  >
                    {formatEntry(value, decimals)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
