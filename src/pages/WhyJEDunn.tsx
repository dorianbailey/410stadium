import { Link } from 'react-router-dom';
import { FABS, PHASE_NOTES } from '../data/content';
import { SourceLink } from '../components/SourceLink';
import { ConceptNotice } from '../components/LoadingState';
import { SCHEDULE } from '../features/construction/phase';

const CASES = [
  {
    id: 'arizona',
    name: 'University of Arizona Stadium — east sideline renovation',
    role: 'Design-builder',
    what: 'Demolished and rebuilt the east sideline concourse (≈45,000 SF): a new 48-inch storm line, slab-on-grade, restrooms, concessions, a recruiting lounge, re-seating of the lower bowl and year-round storage, on an aggressive timeline for the 2018 season.',
    relates: 'Same interfaces as Behrend\'s concourse, restrooms, concessions, storm drainage and seating — and the same pressure to lock budgets early through early trade-partner selection.',
    differs: 'A renovation of an existing major-college stadium, not a new Division III facility.',
    see: '/tour?stop=concourses',
  },
  {
    id: 'georgia-state',
    name: 'Georgia State University — Turner Field conversion',
    role: 'Builder',
    what: 'Converted the former baseball park into Georgia State\'s football stadium in a little under five months: a new seating bowl, FieldTurf, new lighting and a new locker room.',
    relates: 'Seating bowl, synthetic turf, field lighting and locker rooms installed under a fixed season deadline.',
    differs: 'A conversion of an existing structure. The five-month duration must not be read as a schedule promise for new construction at Behrend.',
    see: '/tour?stop=field',
  },
  {
    id: 'georgia-tech',
    name: 'Georgia Tech — football locker room renovation',
    role: 'Builder',
    what: 'Occupied renovation of over 8,000 SF with 116 custom lockers, completed in about six months before fall camp, including managing unforeseen subsurface conditions.',
    relates: 'Locker design, durable finishes and an immovable athletic deadline — directly relevant to Behrend\'s home and visitor rooms.',
    differs: 'A premium renovation for a single program; Behrend\'s rooms serve multiple sports at a different finish level.',
    see: '/tour?stop=home-locker',
  },
  {
    id: 'georgia-tech-baseball',
    name: 'Georgia Tech — Russ Chandler Stadium renovation',
    role: 'Builder',
    what: 'A new 25,379 SF two-story structure with a history-display atrium, premium seating, concourse restrooms and concessions, and indoor training spaces next to the field.',
    relates: 'Spectator amenities, a history display and athlete training space — echoed by Behrend\'s recognition wall and training room.',
    differs: 'A baseball venue with premium areas that are outside Behrend\'s scope.',
    see: '/tour?stop=history',
  },
  {
    id: 'kansas',
    name: 'University of Kansas School of Business — Capitol Federal Hall',
    role: 'Builder (early preconstruction)',
    what: 'JE Dunn joined very early in design; preconstruction estimates guided the team and the project came in under budget.',
    relates: 'Evidence for the cost-control approach Behrend needs to stay under its $45M cap.',
    differs: 'An academic building, not athletics.',
    see: '/financials',
  },
];

export default function WhyJEDunn() {
  return (
    <div className="page">
      <p className="eyebrow">Why JE Dunn</p>
      <h1>The right fit for a strict budget, an Erie winter and a campus stadium</h1>
      <p className="lede">
        Each reason below starts with a documented JE Dunn capability, shows what it changes on this specific stadium, and links to the place in the model where you can see it. Applications to Behrend are proposed measures; results elsewhere are historical performance, not guarantees.
      </p>

      {FABS.map((f, n) => (
        <article key={f.id} className="fab" style={{ marginTop: 24 }} aria-labelledby={`fab-${f.id}`}>
          <div className="fab-head">
            <p className="eyebrow">Reason {n + 1}</p>
            <h2 id={`fab-${f.id}`} style={{ color: '#fff', margin: 0 }}>{f.title}</h2>
          </div>
          <div className="fab-body">
            <div><h4>Feature</h4><p>{f.feature}</p></div>
            <div><h4>Advantage for Behrend</h4><p>{f.advantage}</p></div>
            <div><h4>Benefit</h4><p><strong>{f.benefit}</strong></p></div>
          </div>
          <p className="fab-applied"><strong>On this stadium:</strong> {f.applied}</p>
          <div className="fab-proof">
            <h4 className="small">Proof</h4>
            <ul>
              {f.proof.map((p) => (
                <li key={p.text}>{p.text} <SourceLink id={p.sourceId} label="Source" /></li>
              ))}
            </ul>
            <div className="card-actions" style={{ paddingTop: 0 }}>
              {f.seeIt.map((s) => (
                <Link key={s.to} className="btn btn--small" to={s.to}>{s.label}</Link>
              ))}
            </div>
            <p className="fab-caveat">{f.caveat}</p>
          </div>
        </article>
      ))}

      <section style={{ marginTop: 40 }} aria-labelledby="f4-h">
        <h2 id="f4-h">Focus 4 at Behrend — where each check would happen</h2>
        <div className="grid-2">
          <ol className="panel small">
            <li><strong>Constructability & third-party peer review</strong> of the documents during preconstruction (January–March 2027 in the proposed schedule).</li>
            <li><strong>Mock-ups</strong> of the envelope, seat module, locker and concession counter before ordering.</li>
            <li><strong>Pre-installation meetings</strong> before each significant scope — utilities, steel erection, MEP rough-in.</li>
            <li><strong>First work-in-place observations</strong> at roughly 10% of footings, risers and the field base, before the work repeats.</li>
          </ol>
          <div className="panel small">
            <p>These checkpoints appear in the construction timeline as proposed Focus 4 steps tied to the active phase. No inspections have been performed for this concept.</p>
            <p><SourceLink id="quality" label="JE Dunn Quality — Focus 4" /> · <SourceLink id="vdc" label="JE Dunn VDC" /></p>
            <Link className="btn" to="/construction?m=31&coord=1">Open the coordination view</Link>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 40 }} aria-labelledby="cases-h">
        <h2 id="cases-h">Case studies, in context</h2>
        <div className="grid-2">
          {CASES.map((c) => (
            <article key={c.id} className="card">
              <h3>{c.name}</h3>
              <p className="tiny muted">JE Dunn role: {c.role}</p>
              <p className="small">{c.what}</p>
              <p className="small"><strong>Why it matters for Behrend:</strong> {c.relates}</p>
              <p className="small muted"><strong>How it differs:</strong> {c.differs}</p>
              <div className="card-actions">
                <SourceLink id={c.id} label="JE Dunn project page" />
                <Link className="btn btn--small" to={c.see}>See the related space</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 40 }} aria-labelledby="phase-h2">
        <h2 id="phase-h2">Proof at every stage of the build</h2>
        <div className="table-wrap panel">
          <table className="stack-sm">
            <caption>Proposed application of JE Dunn methods by construction phase</caption>
            <thead><tr><th>Stage</th><th>What JE Dunn would do</th><th>Checkpoint</th><th>Source</th></tr></thead>
            <tbody>
              {PHASE_NOTES.map((p) => (
                <tr key={p.title}>
                  <td className="stack-title"><strong>{p.title}</strong></td>
                  <td className="small" data-label="What JE Dunn would do">{p.text}</td>
                  <td className="small" data-label="Checkpoint">{p.gate ?? '—'}</td>
                  <td data-label="Source"><SourceLink id={p.sourceId} label="Source" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginTop: 40 }} className="panel" aria-labelledby="winter-h2">
        <h2 id="winter-h2">Planning for winter, not promising perfect weather</h2>
        <p>
          {SCHEDULE.weatherPlan} In the proposed sequence that means grading and drainage before the 2027 freeze-up, foundations completed and underground utilities installed after the 2028 thaw, the grandstands up before winter 2028, and the building dried in so interior trades keep working through winter 2029. These are proposed measures; nobody can guarantee zero weather delay, and the timeline&apos;s heavy lake-effect mode shows what happens when winter is worse than normal.
        </p>
        <p className="small"><SourceLink id="climate" label="NWS Erie normals" /> · <SourceLink id="concrete" label="ACI cold-weather concreting" /> · <SourceLink id="cold-stress" label="OSHA cold stress" /></p>
        <Link className="btn btn--primary" to="/construction?m=12&weather=heavy">See a heavy-winter month</Link>
      </section>
      <div style={{ marginTop: 24 }}>
        <ConceptNotice>JE Dunn capabilities are summarized from JE Dunn&apos;s own public pages. This is an independent classroom proposal, not a JE Dunn publication, and implies no endorsement by JE Dunn or Penn State.</ConceptNotice>
      </div>
    </div>
  );
}
