/** Shown while the code of a lazily loaded page arrives. */
export function PageFallback() {
  return (
    <p aria-busy="true" className="text-muted">
      Cargando…
    </p>
  );
}
