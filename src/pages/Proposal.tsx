import { Link } from 'react-router-dom';
import project from '../data/project.json';
import { budgetLines, CAP_USD, formatUSD, HEADROOM_USD, PROPOSED_USD, RESERVE_USD } from '../domain/budget';
import { FinalClose } from '../features/sales/FinalClose';
import { ConceptNotice } from '../components/LoadingState';
import { FABS } from '../data/content';
import { SourceLink } from '../components/SourceLink';
import { SCHEDULE } from '../features/construction/phase';

export default function Proposal() {
  return (
    <div className="page narrow">
      <p className="eyebrow">Final proposal · classroom agreement summary</p>
      <h1>Penn State Behrend Multi-Sport Stadium</h1>
      <p className="lede">JE Dunn Construction&apos;s final proposal to Penn State Behrend for a 3,000–5,000-seat multi-sport stadium at Behrend Fields, with a four-year project schedule from January 2027 through December 2030 and a target opening in Fall 2030.</p>
      <p className="no-print">
        <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
      </p>

      <section className="panel" aria-labelledby="terms-h">
        <h2 id="terms-h">Revised contract terms</h2>
        <div className="table-wrap">
          <table>
            <tbody>
              <tr><th scope="row">Price</th><td>{project.contract.price} ({formatUSD(HEADROOM_USD)} below the {formatUSD(CAP_USD)} maximum), including a {formatUSD(RESERVE_USD)} contingency reserve.</td></tr>
              <tr><th scope="row">Payment</th><td>{project.contract.payment}.</td></tr>
              <tr><th scope="row">Project period</th><td>{project.contract.projectPeriod}.</td></tr>
              <tr><th scope="row">Target opening</th><td>{project.contract.targetOpening}, with closeout by year-end.</td></tr>
              <tr><th scope="row">Location</th><td>{project.site.location}. The final footprint and orientation remain subject to site verification.</td></tr>
              <tr><th scope="row">Scope</th><td>{project.contract.scope}.</td></tr>
              <tr><th scope="row">After construction</th><td>The original one-year correction period, system commissioning, seasonal tuning, and facility staff training provisions remain in effect.</td></tr>
              <tr><th scope="row">Assumptions</th><td>Required capacity of 3,000–5,000 seats. All permits are assumed to have already been acquired, so there is no permit line item.</td></tr>
              <tr><th scope="row">3D concept model</th><td>A conceptual 4,000-seat stadium within the required range: two grandstands, home and visitor locker rooms, athletic training and equipment storage, concessions, restrooms, a press box, accessible seating and routes, field lighting, a scoreboard and a recognition wall. {project.designIntent}.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" style={{ marginTop: 20 }} aria-labelledby="sched-h">
        <h2 id="sched-h">Four-year construction schedule (2027–2030)</h2>
        <dl className="year-list">
          {SCHEDULE.years.map((y) => (
            <div key={y.year}>
              <dt>{y.year}</dt>
              <dd>{y.scope}</dd>
            </div>
          ))}
        </dl>
        <p className="small">{SCHEDULE.weatherPlan}</p>
        <p className="no-print small"><Link to="/construction">See every month in 3D →</Link></p>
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
        <p className="tiny muted">{project.contract.validation}</p>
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
