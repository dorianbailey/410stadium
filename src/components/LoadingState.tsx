export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ConceptNotice({ children }: { children?: React.ReactNode }) {
  return (
    <p className="concept-notice">
      <strong>Concept notice:</strong> {children ?? 'Independent academic proposal. Model geometry, dates, simulated weather and costs are illustrative, not an official JE Dunn bid or Penn State project.'}
    </p>
  );
}
