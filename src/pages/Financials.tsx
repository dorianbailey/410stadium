import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { budgetDrivers, budgetLines, CAP_USD, checkBudget, formatMillions, formatUSD, pct, PROPOSED_USD } from '../domain/budget';
import { BudgetKPIs, CapBar } from '../features/financials/BudgetSummary';
import type { BudgetId } from '../domain/types';
import { tourStops } from '../scenes/tourStops';
import { ConceptNotice } from '../components/LoadingState';
import { SourceLink } from '../components/SourceLink';

const MODEL_STOP: Record<BudgetId, string> = {
  site: 'arrival',
  structure: 'concourses',
  seating: 'west-stands',
  athletics: 'home-locker',
  mep: 'operations',
  technology: 'press',
  accessibility: 'accessible',
  finishes: 'history',
  management: 'operations',
  reserve: 'arrival',
};

export default function Financials() {
  const [params, setParams] = useSearchParams();
  const sel = (params.get('cat') as BudgetId | null) ?? null;
  const selected = budgetLines.find((l) => l.id === sel) ?? null;
  const detail = useRef<HTMLDivElement>(null);
  const check = checkBudget();
  const max = Math.max(...budgetLines.map((l) => l.usd));
  useEffect(() => {
    if (selected) detail.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selected]);
  const select = (id: BudgetId) => {
    const next = new URLSearchParams(params);
    if (sel === id) next.delete('cat');
    else next.set('cat', id);
    setParams(next, { replace: true });
  };
  const stopFor = (id: BudgetId) => tourStops.find((s) => s.id === MODEL_STOP[id])!;

  return (
    <div className="page">
      <p className="eyebrow">Financials</p>
      <h1>Where the $43.5 million goes</h1>
      <p className="lede">
        Ten categories add up to a fixed proposed price of {formatUSD(PROPOSED_USD)} — {formatUSD(CAP_USD - PROPOSED_USD)} below Behrend&apos;s {formatUSD(CAP_USD)} maximum — with a $3.5 million contingency already included, not added on top.
      </p>
      <BudgetKPIs />
      <div className="panel">
        <CapBar />
      </div>

      <section style={{ marginTop: 32 }} aria-labelledby="chart-h">
        <h2 id="chart-h">Interactive budget</h2>
        <p className="small muted">Select a category to see what it pays for and highlight the related geometry in the 3D model.</p>
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="panel budget-chart" role="group" aria-label="Budget categories">
            {budgetLines.map((l) => (
              <button key={l.id} className={`budget-row ${l.id === 'reserve' ? 'reserve' : ''}`} aria-pressed={sel === l.id} onClick={() => select(l.id)}>
                <span className="lbl">{l.label}</span>
                <span className="track" aria-hidden="true"><span className="fill" style={{ width: `${(l.usd / max) * 100}%`, display: 'block' }} /></span>
                <span className="amt">{formatMillions(l.usd)}</span>
              </button>
            ))}
          </div>
          <div className="panel" ref={detail} aria-live="polite">
            {selected ? (
              <>
                <p className="eyebrow">{pct(selected.usd, PROPOSED_USD)}% of the proposed total</p>
                <h3>{selected.label} — {formatUSD(selected.usd)}</h3>
                <p>{budgetDrivers[selected.id]}</p>
                {selected.id !== 'reserve' && selected.id !== 'management' ? (
                  <p>
                    <Link className="btn btn--primary" to={`/tour?stop=${stopFor(selected.id).id}&budget=${selected.id}`}>
                      Highlight in the 3D model ({stopFor(selected.id).name})
                    </Link>
                  </p>
                ) : (
                  <p className="small muted">{selected.id === 'reserve' ? 'Contingency is not tied to specific geometry; it is held for unknowns such as subsurface conditions or weather protection.' : 'Design, engineering and management services are not geometry; their effect appears in the model coordination and quality checkpoints.'}</p>
                )}
                <p className="small">
                  Schedule progress is not spending progress: the timeline&apos;s percent complete measures illustrative work units, not invoices against this line.
                </p>
              </>
            ) : (
              <>
                <h3>Select a category</h3>
                <p className="small">The detail and a link to highlight it in the 3D model appear here.</p>
              </>
            )}
          </div>
        </div>
      </section>

      <section style={{ marginTop: 32 }} aria-labelledby="table-h">
        <h2 id="table-h">Itemized proposal</h2>
        <div className="table-wrap panel">
          <table className="stack-sm">
            <caption>Proposed allocation (integer US dollars)</caption>
            <thead>
              <tr><th>Category</th><th className="num">Proposed cost</th><th className="num">Share of total</th><th>Main cost drivers</th></tr>
            </thead>
            <tbody>
              {budgetLines.map((l) => (
                <tr key={l.id} id={`cat-${l.id}`}>
                  <td className="stack-title"><strong>{l.label}</strong></td>
                  <td className="num" data-label="Proposed cost">{formatUSD(l.usd)}</td>
                  <td className="num" data-label="Share of total">{pct(l.usd, PROPOSED_USD)}%</td>
                  <td className="small" data-label="Main cost drivers">{budgetDrivers[l.id]}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td className="stack-title">Total proposed investment</td><td className="num" data-label="Amount">{formatUSD(check.total)}</td><td className="num" data-label="Share">100%</td><td className="stack-empty" /></tr>
              <tr><td className="stack-title">Maximum budget</td><td className="num" data-label="Amount">{formatUSD(CAP_USD)}</td><td className="stack-empty" /><td className="stack-empty" /></tr>
              <tr><td className="stack-title">Amount below maximum</td><td className="num" data-label="Amount">{formatUSD(check.headroom)}</td><td className="num" data-label="Share">{check.headroomShareOfCap}% of cap</td><td className="stack-empty" /></tr>
            </tfoot>
          </table>
        </div>
        <p className="small" style={{ marginTop: 10 }}>
          Allocated scope (all categories except contingency): {formatUSD(check.nonContingency)}. Contingency {formatUSD(check.reserve)} = {check.reserveShareOfTotal}% of the {formatMillions(check.total)} total, or {check.reserveShareOfNonContingency}% of the {formatMillions(check.nonContingency)} allocated scope.
        </p>
      </section>

      <section style={{ marginTop: 32 }} className="grid-2" aria-label="Terms and assumptions">
        <div className="panel">
          <h3>What this price assumes</h3>
          <ul className="small">
            <li>All permits are assumed to have already been acquired, so there is no permit line item.</li>
            <li>No new funding sources, financing, naming-rights or revenue commitments are assumed.</li>
            <li>Contract terms: a fixed proposed price of $43,500,000, with full payment due upon signing.</li>
            <li>Facility capacity: 3,000–5,000 seats required; the model uses 4,000 illustrative positions. Dividing the total by 4,000 (≈ $10,875 per position) describes this concept only and is not a benchmark or a price per seat.</li>
            <li>JE Dunn will evaluate these allocations against final specifications and the revised four-year schedule (January 2027 – December 2030) through its preconstruction cost planning.</li>
            <li>The stadium is designed for future expansion and energy-efficient operation.</li>
            <li>Budget allocations are conceptual estimates; the revised duration, site conditions and associated costs require validation before a binding construction agreement.</li>
          </ul>
        </div>
        <div className="panel">
          <h3>How JE Dunn protects the number</h3>
          <p className="small">
            Target Value Delivery sets target values per scope early and compares design options against cost models before decisions are locked, and model-based continuous estimating keeps the estimate current as the design develops. <SourceLink id="tvd" label="JE Dunn preconstruction" />
          </p>
          <p className="small">
            Qualitative opportunities for Behrend — ticket sales, concessions, sponsorships, event hosting and operating efficiency — are potential benefits only; no revenue or ROI figures are claimed.
          </p>
          <Link className="btn" to="/why-je-dunn">See the evidence</Link>
        </div>
      </section>
      <div style={{ marginTop: 24 }}>
        <ConceptNotice>Proposed classroom estimates, not an official JE Dunn bid or quantity takeoff.</ConceptNotice>
      </div>
      <p className="no-print" style={{ marginTop: 16 }}>
        <Link className="btn btn--accent" to="/proposal">Review the final proposal</Link>
      </p>
    </div>
  );
}
