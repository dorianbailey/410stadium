import { CAP_USD, checkBudget, formatMillions, formatUSD, HEADROOM_USD, PROPOSED_USD, RESERVE_USD } from '../../domain/budget';

/** Cap vs proposal bar: reserve shown inside the proposal, headroom outside it. */
export function CapBar() {
  const c = checkBudget();
  const base = ((PROPOSED_USD - RESERVE_USD) / CAP_USD) * 100;
  const res = (RESERVE_USD / CAP_USD) * 100;
  const head = (HEADROOM_USD / CAP_USD) * 100;
  return (
    <figure style={{ margin: 0 }}>
      <figcaption className="small" style={{ fontWeight: 700, color: 'var(--navy)' }}>
        Proposal vs. Behrend&apos;s {formatMillions(CAP_USD)} maximum
      </figcaption>
      <div className="cap-bar" role="img" aria-label={`Of the ${formatUSD(CAP_USD)} cap: ${formatUSD(PROPOSED_USD - RESERVE_USD)} allocated scope, ${formatUSD(RESERVE_USD)} included contingency, ${formatUSD(HEADROOM_USD)} unused headroom.`}>
        <div className="seg-a" style={{ width: `${base}%` }} />
        <div className="seg-r" style={{ left: `${base}%`, width: `${res}%` }} />
        <div className="seg-h" style={{ width: `${head}%` }} />
      </div>
      <div className="cap-legend">
        <span><i style={{ background: 'var(--deep)' }} />Allocated scope {formatMillions(PROPOSED_USD - RESERVE_USD)}</span>
        <span><i style={{ background: 'var(--amber-bright)' }} />Contingency (included) {formatMillions(RESERVE_USD)}</span>
        <span><i style={{ background: '#d7f0df', border: '1px dashed var(--green)' }} />Headroom {formatMillions(HEADROOM_USD)} ({c.headroomShareOfCap.replace(/0+$/, '')}% of cap)</span>
      </div>
      {c.errors.length > 0 && <p className="status-warn">Budget data check failed: {c.errors.join(' ')}</p>}
    </figure>
  );
}

export function BudgetKPIs() {
  const c = checkBudget();
  return (
    <div className="kpis">
      <div className="kpi"><div className="k">Proposed total</div><div className="v">{formatUSD(c.total)}</div><div className="s">fixed proposed classroom price</div></div>
      <div className="kpi"><div className="k">Maximum budget</div><div className="v">{formatUSD(CAP_USD)}</div><div className="s">Behrend&apos;s cap</div></div>
      <div className="kpi"><div className="k">Below the cap</div><div className="v">{formatUSD(c.headroom)}</div><div className="s">{c.headroomShareOfCap}% of the cap</div></div>
      <div className="kpi"><div className="k">Contingency (included)</div><div className="v">{formatUSD(c.reserve)}</div><div className="s">{c.reserveShareOfTotal}% of total · {c.reserveShareOfNonContingency}% of {formatMillions(c.nonContingency)} allocated scope</div></div>
    </div>
  );
}
