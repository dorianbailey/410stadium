import { Link } from 'react-router-dom';
import project from '../data/project.json';
import { budgetLines, CAP_USD, formatUSD, HEADROOM_USD, PROPOSED_USD, RESERVE_USD } from '../domain/budget';
import { FinalClose } from '../features/sales/FinalClose';
import { ConceptNotice } from '../components/LoadingState';
import { FABS } from '../data/content';
import { SourceLink } from '../components/SourceLink';

export default function Proposal() {
  return (
    <div className="page narrow">
      <p className="eyebrow">Final proposal · classroom agreement summary</p>
      <h1>Penn State Behrend Multi-Sport Stadium</h1>
      <p className="lede">JE Dunn Construction&apos;s final proposal to Penn State Behrend for a 3,000–5,000-seat multi-sport stadium at Behrend Fields.</p>
      <p className="no-print">
        <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
      </p>

      <section className="panel" aria-labelledby="terms-h">
        <h2 id="terms-h">Terms</h2>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr><th scope="row">Price</th><td>Fixed proposed price of <strong>{formatUSD(PROPOSED_USD)}</strong> ({formatUSD(HEADROOM_USD)} below the {formatUSD(CAP_USD)} maximum), including a {formatUSD(RESERVE_USD)} contingency reserve.</td></tr>
              <tr><th scope="row">Payment</th><td>{project.contract.payment}.</td></tr>
              <tr><th scope="row">Construction</th><td>{project.contract.construction}, per the written proposal. The site&apos;s four-year visualization (2027–2030) is an illustrative alternative, not a change to these dates.</td></tr>
              <tr><th scope="row">Scope</th><td>Spectator seating (3,000–5,000 required; 4,000 positions in the illustrative model), multi-sport athletic facilities and playing surface, home and visitor locker rooms, athletic training and equipment storage, concessions, restrooms, press box, accessibility features, stadium technology and a recognition wall. Designed to allow future expansion (not funded).</td></tr>
              <tr><th scope="row">Handover</th><td>{project.contract.handover.join('; ')}.</td></tr>
              <tr><th scope="row">Correction period</th><td>{project.contract.warranty}.</td></tr>
              <tr><th scope="row">Assumptions</th><td>All permits acquired before physical work (no permit line item). No new funding sources assumed.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" style={{ marginTop: 20 }} aria-labelledby="budget-h">
        <h2 id="budget-h">Budget</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Category</th><th className="num">Proposed allocation</th></tr></thead>
            <tbody>
              {budgetLines.map((l) => <tr key={l.id}><td>{l.label}</td><td className="num">{formatUSD(l.usd)}</td></tr>)}
            </tbody>
            <tfoot>
              <tr><td>Total proposed investment</td><td className="num">{formatUSD(PROPOSED_USD)}</td></tr>
              <tr><td>Amount below maximum budget</td><td className="num">{formatUSD(HEADROOM_USD)}</td></tr>
            </tfoot>
          </table>
        </div>
        <p className="tiny muted">The allocations are proposed estimates, not a verified contractor cost estimate.</p>
      </section>

      <section className="panel" style={{ marginTop: 20 }} aria-labelledby="why-h">
        <h2 id="why-h">Why JE Dunn</h2>
        <ol>
          {FABS.map((f) => (
            <li key={f.id} style={{ marginBottom: 10 }}>
              <strong>{f.title}.</strong> {f.benefit} <SourceLink id={f.proof[0].sourceId} label="Source" />
            </li>
          ))}
        </ol>
        <p className="no-print"><Link to="/why-je-dunn">Full evidence and case studies →</Link></p>
      </section>

      <section style={{ marginTop: 24 }}>
        <FinalClose headingId="final-h" showReview={false} />
      </section>
      <div style={{ marginTop: 20 }}>
        <ConceptNotice>This summary is an on-site classroom document, not an official signed contract. The accept button is a demonstration only and collects no data.</ConceptNotice>
      </div>
    </div>
  );
}
