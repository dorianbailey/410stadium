import { Link } from 'react-router-dom';
import { tourStops } from './tourStops';

const PHASES = [
  { file: 'existing', label: 'Existing site (Jan 2027)' },
  { file: 'site', label: 'Earthwork & drainage (2027)' },
  { file: 'foundation', label: 'Foundations (winter 2027–28)' },
  { file: 'structure', label: 'Steel & risers (2028–29)' },
  { file: 'enclosure', label: 'Enclosure & rough-in (2029)' },
  { file: 'finished', label: 'Completed design (fall 2030)' },
];

/** Non-interactive fallback: phase renders generated from the same model + HTML stop list. */
export function ViewerFallback({ mode, reason, onRetry }: { mode: 'timeline' | 'tour'; reason: string; onRetry?: () => void }) {
  const base = import.meta.env.BASE_URL;
  return (
    <div className="fallback" role="region" aria-label="Non-interactive fallback view">
      <p className="concept-notice">
        <strong>Fallback — not interactive 3D.</strong> {reason} The images below were rendered from this site&apos;s own 3D model. All proposal, financial and source information remains available.
        {onRetry && (
          <>
            {' '}
            <button className="btn btn--small" onClick={onRetry}>Retry 3D</button>
          </>
        )}
      </p>
      {mode === 'timeline' ? (
        <div className="fallback-grid">
          {PHASES.map((p) => (
            <figure key={p.file}>
              <img src={`${base}assets/fallback/${p.file}.jpg`} alt={`Model render: ${p.label}`} loading="lazy" />
              <figcaption>{p.label}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <ol className="stop-list">
          {tourStops.map((s) => (
            <li key={s.id} style={{ marginBottom: 10 }}>
              <strong>{s.name}</strong> — {s.benefit}
              <figure style={{ margin: '6px 0' }}>
                <img src={`${base}assets/fallback/stop-${s.id}.jpg`} alt={`Model render of the ${s.name}`} loading="lazy" style={{ borderRadius: 6, maxWidth: 420 }} />
              </figure>
            </li>
          ))}
        </ol>
      )}
      <p>
        <Link to="/financials">Financials</Link> · <Link to="/why-je-dunn">Why JE Dunn</Link> · <Link to="/proposal">Final proposal</Link>
      </p>
    </div>
  );
}
