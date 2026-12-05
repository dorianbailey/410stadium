import { lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FABS } from '../data/content';
import { CAP_USD, formatMillions, HEADROOM_USD, PROPOSED_USD, RESERVE_USD } from '../domain/budget';
import { climate } from '../domain/weather';
import { useViewer } from '../state/viewerState';
import { CapBar } from '../features/financials/BudgetSummary';
import { FinalClose } from '../features/sales/FinalClose';
import { SourceLink } from '../components/SourceLink';

const TimeMachine = lazy(() => import('../features/construction/TimeMachine').then((m) => ({ default: m.TimeMachine })));

function Poster() {
  return (
    <div className="viewer" style={{ display: 'grid', placeItems: 'center' }}>
      <img src={`${import.meta.env.BASE_URL}assets/fallback/poster.jpg`} alt="Rendered view of the completed conceptual stadium at Behrend Fields" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      <div className="viewer-loading" role="status">
        <div className="spinner" aria-hidden="true" />
        <span>Loading the 3D construction time machine…</span>
      </div>
    </div>
  );
}

export default function Home() {
  const v = useViewer();
  const nav = useNavigate();
  const demo = [
    { t: 'Existing site, January 2027', d: 'Snow on the existing Behrend Fields; no construction yet.', run: () => v.set({ month: 0, weather: 'normal', compare: 'none', playing: false }) },
    { t: 'Summer 2027 site work', d: 'Mobilization, clearing within work limits, grading and drainage.', run: () => v.set({ month: 7, compare: 'none' }) },
    { t: 'Winter 2028 lake-effect stress test', d: 'Exterior work held, curing blankets, offsite fabrication continues.', run: () => v.set({ month: 12, weather: 'heavy', compare: 'none' }) },
    { t: '2029 enclosure + VDC coordination', d: 'Enclosure and building systems with the coordination view on.', run: () => v.set({ month: 31, weather: 'normal', compare: 'none', layers: { ...v.layers, coordination: true, roofCutaway: true } }) },
    { t: 'Fall 2030 opening', d: 'Locker rooms, concessions, seating, playing surface, testing and staff training complete.', run: () => v.set({ month: 45, layers: { ...v.layers, coordination: false, roofCutaway: false }, compare: 'none' }) },
    { t: 'Walk the stadium', d: 'Plaza → seats → press box → locker room.', run: () => nav('/tour?stop=arrival') },
    { t: 'Financials and the close', d: '$43.5M, $1.5M below the cap, then accept the proposal.', run: () => nav('/financials') },
  ];
  return (
    <>
      <section className="hero" aria-labelledby="hero-h">
        <div className="hero-inner">
          <div className="hero-top">
            <div>
              <p className="eyebrow">JE Dunn Construction | Penn State Behrend | Concept proposal</p>
              <h1 id="hero-h">See Behrend&apos;s next athletic landmark take shape.</h1>
              <p className="lead">
                Explore the proposed multi-sport stadium from the existing fields to the completed facility, see how winter affects the construction sequence, and walk through the spaces designed for athletes, spectators and the university.
              </p>
              <p className="hero-facts">
                <span>Behrend Fields · northwestern side of campus</span>
                <span>Construction January 2027 – December 2030</span>
                <span>Target opening Fall 2030</span>
              </p>
              <div className="hero-ctas">
                <a className="btn btn--accent" href="#time-machine" onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('time-machine')?.scrollIntoView({ behavior: 'smooth' });
                  v.set({ engaged: true });
                }}>
                  Explore construction
                </a>
                <Link className="btn" to="/tour">Tour the completed stadium</Link>
              </div>
            </div>
            <dl className="figures" aria-label="Key figures">
              <div><dt>Proposed investment</dt><dd>{formatMillions(PROPOSED_USD)}<small>includes {formatMillions(RESERVE_USD)} contingency</small></dd></div>
              <div><dt>Below maximum budget</dt><dd>{formatMillions(HEADROOM_USD)}<small>under the {formatMillions(CAP_USD)} cap</small></dd></div>
              <div><dt>Required capacity</dt><dd>3,000–5,000<small>seat scope</small></dd></div>
              <div><dt>Illustrative model</dt><dd>4,000<small>positions incl. accessible (design assumption)</small></dd></div>
            </dl>
          </div>
        </div>
      </section>
      <div id="time-machine" className="hero-tm">
        <Suspense fallback={<Poster />}>
          <TimeMachine variant="hero" />
        </Suspense>
      </div>

      <section className="section" aria-labelledby="winter-h">
        <p className="eyebrow">Built for an Erie winter</p>
        <h2 id="winter-h">Planning around {climate.annualSnowfall} inches of normal annual snowfall</h2>
        <div className="grid-3">
          <div className="kpi"><div className="k">January normal</div><div className="v">{climate.monthly[0].snowIn} in</div><div className="s">snowfall · high {climate.monthly[0].highF}°F / low {climate.monthly[0].lowF}°F</div></div>
          <div className="kpi"><div className="k">December normal</div><div className="v">{climate.monthly[11].snowIn} in</div><div className="s">snowfall — winter starts early on the lake</div></div>
          <div className="kpi"><div className="k">Simulation</div><div className="v">3 modes</div><div className="s">normal, heavy lake-effect and mild — deterministic and clearly synthetic</div></div>
        </div>
        <p className="small muted" style={{ marginTop: 12 }}>
          Normals are 1991–2020 values for Erie International Airport, used as a regional proxy — not a forecast. <SourceLink id="climate" label="NWS Erie normals" />
        </p>
      </section>

      <section className="section" aria-labelledby="why-h">
        <p className="eyebrow">Why JE Dunn for this stadium</p>
        <h2 id="why-h">Three capabilities, tied directly to Behrend&apos;s project</h2>
        <div className="grid-3">
          {FABS.map((f) => (
            <article key={f.id} className="card">
              <h3>{f.title}</h3>
              <p className="small">{f.benefit}</p>
              <p className="tiny muted">{f.proof[0].text}</p>
              <div className="card-actions">
                <SourceLink id={f.proof[0].sourceId} />
              </div>
            </article>
          ))}
        </div>
        <p style={{ marginTop: 16 }}>
          <Link className="btn" to="/why-je-dunn">See the evidence and case studies →</Link>
        </p>
      </section>

      <section className="section" aria-labelledby="money-h">
        <p className="eyebrow">Financials</p>
        <h2 id="money-h">{formatMillions(PROPOSED_USD)} proposed — {formatMillions(HEADROOM_USD)} below the {formatMillions(CAP_USD)} maximum</h2>
        <div className="panel">
          <CapBar />
          <p className="small muted">Proposed classroom estimates, not an official JE Dunn bid or quantity takeoff. Permits are assumed acquired, so no permit line item appears.</p>
          <Link className="btn btn--primary" to="/financials">Explore the itemized budget</Link>
        </div>
      </section>

      <section className="section no-print" aria-labelledby="demo-h">
        <p className="eyebrow">Presenter route · about 4 minutes</p>
        <h2 id="demo-h">Demo route</h2>
        <ol className="demo-steps">
          {demo.map((d) => (
            <li key={d.t}>
              <button onClick={() => {
                d.run();
                if (!d.t.startsWith('Walk') && !d.t.startsWith('Financials')) document.getElementById('time-machine')?.scrollIntoView({ behavior: 'smooth' });
              }}>
                <span><strong>{d.t}</strong><span>{d.d}</span></span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" aria-labelledby="close-h">
        <FinalClose headingId="close-h" />
      </section>
    </>
  );
}
