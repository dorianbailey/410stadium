import { SOURCES } from '../components/SourceLink';
import site from '../data/site.json';
import project from '../data/project.json';
import { climate } from '../domain/weather';
import { TOTAL_POSITIONS, SEATING } from '../scenes/layout';
import { countPositions } from '../scenes/seating';

export default function Sources() {
  const c = countPositions();
  return (
    <div className="page narrow">
      <p className="eyebrow">Sources &amp; assumptions</p>
      <h1>How this proposal site was built — and its limits</h1>

      <section className="panel" aria-labelledby="status-h">
        <h2 id="status-h">Status</h2>
        <p>{project.status}. Penn State Behrend is the buyer in a classroom exercise; JE Dunn is the seller being represented by students. There is no real-world signed agreement, bid or endorsement.</p>
      </section>

      <section className="panel" style={{ marginTop: 16 }} aria-labelledby="conf-h">
        <h2 id="conf-h">Scope conflicts and how they are handled</h2>
        <ul>
          <li><strong>Schedule.</strong> The final proposal sets a four-year project period, January 2027 through December 2030, with a target opening in Fall 2030 and closeout by year-end, and gives the scope for each year. The month-by-month task dates in the timeline are this site&apos;s sequencing inside those years, not a contractor schedule.</li>
          <li><strong>Price.</strong> An earlier $75M version exceeded the $45M cap. The final proposal is $43.5M including a $3.5M contingency; no stale figures appear in the data. Budget allocations are conceptual estimates; the revised duration, site conditions and associated costs require validation before a binding construction agreement.</li>
          <li><strong>Location.</strong> {site.proposalLocation}</li>
          <li><strong>Capacity.</strong> Requirement 3,000–5,000 seats. The model generates {TOTAL_POSITIONS.toLocaleString()} positions ({SEATING.stands} stands × {SEATING.blocks} blocks × {SEATING.rows} rows × {SEATING.positionsPerRow}), including {c.wheelchair} wheelchair and {c.companion} companion positions inside the total — a design assumption, not a promised final seat count.</li>
          <li><strong>Blueprint.</strong> The team&apos;s original blueprint was not included in the handoff, so the layout is an original concept drawn to the stated assumptions. It should be overridden by the verified blueprint where they differ.</li>
        </ul>
      </section>

      <section className="panel" style={{ marginTop: 16 }} aria-labelledby="geo-h">
        <h2 id="geo-h">Geographic confidence</h2>
        <p>{site.status}</p>
        <ul className="small">
          {site.relationshipsFromOfficialMap.map((r) => <li key={r}>{r}</li>)}
          <li><strong>Coordinate system:</strong> {site.crs}</li>
          <li><strong>Terrain:</strong> {site.elevationDatum}</li>
          <li><strong>Orientation:</strong> {site.orientationAssumption}</li>
          <li><strong>Accuracy:</strong> {site.approximationQuality}</li>
        </ul>
        <p className="small">No Google Earth, Google Maps or Street View imagery is used, cached or imitated. Official map art is not republished; consult the official campus map directly.</p>
      </section>

      <section className="panel" style={{ marginTop: 16 }} aria-labelledby="clim-h">
        <h2 id="clim-h">Climate and simulated weather</h2>
        <p className="small">
          Climate inputs are the {climate.period} NWS normals for {climate.station} (annual snowfall {climate.annualSnowfall} in). Daily weather in the timeline is synthetic and deterministic — illustrative, not a forecast, not observations and not calibrated meteorology. Snowfall totals are never shown as snow depth. Work-status thresholds are demonstration parameters, not OSHA/ACI requirements or engineering decisions.
        </p>
      </section>

      <section className="panel" style={{ marginTop: 16 }} aria-labelledby="rights-h">
        <h2 id="rights-h">Model, assets and rights</h2>
        <ul className="small">
          <li>All 3D geometry is generated procedurally by this site&apos;s own code from one layout definition; the same model drives the timeline, aerial view and walkthrough. It is not a JE Dunn model or a certified BIM deliverable.</li>
          <li>Textures and signs are drawn at runtime from text; there are no stock photos, case-study photos, university logos or JE Dunn logos. "Behrend Stadium" is an original project wordmark.</li>
          <li>Code dependencies: React, three.js, React Three Fiber, Drei, camera-controls, Zustand, React Router (MIT licenses). See credits.json in the repository.</li>
          <li>Dimensions, rooms and fixtures are conceptual and not reviewed for code compliance (egress, ADA, structural, MEP, stormwater). The classroom assumption that permits are acquired is not an approval of this model.</li>
        </ul>
      </section>

      <section style={{ marginTop: 24 }} aria-labelledby="reg-h">
        <h2 id="reg-h">Source register</h2>
        <div className="table-wrap panel">
          <table className="stack-sm">
            <thead><tr><th>Source</th><th>Used for</th></tr></thead>
            <tbody>
              {SOURCES.map((s) => (
                <tr key={s.id}>
                  <td>
                    <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
                    <br />
                    <span className="tiny muted">{s.publisher}</span>
                  </td>
                  <td className="small" data-label="Used for">{s.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tiny muted">Company and campus pages were checked December 4, 2026.</p>
      </section>
      <p className="no-print" style={{ marginTop: 16 }}>
        <button className="btn" onClick={() => window.print()}>Print this page</button>
      </p>
    </div>
  );
}
