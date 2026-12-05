import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <p className="footer-title">Independent academic project</p>
          <p>
            A classroom sales proposal presenting JE Dunn Construction to Penn State Behrend as the buyer. It is not an official JE Dunn bid, Penn State project, endorsement or signed agreement.
            Dates, weather, model geometry and costs are conceptual.
          </p>
        </div>
        <div>
          <p className="footer-title">Explore</p>
          <ul>
            <li><Link to="/construction">Construction time machine</Link></li>
            <li><Link to="/tour">Virtual tour</Link></li>
            <li><Link to="/financials">Financials</Link></li>
            <li><Link to="/proposal">Final proposal</Link></li>
            <li><Link to="/sources">Sources &amp; assumptions</Link></li>
          </ul>
        </div>
        <div>
          <p className="footer-title">Controls</p>
          <p className="small">
            Timeline: drag the month slider or use ← → keys; Space plays/pauses when the slider is focused. 3D: drag to orbit, scroll/pinch to zoom, right-drag or two fingers to pan. Tour: W A S D / arrow keys to walk, drag to look, Esc to release mouse look.
          </p>
          <button className="btn btn--ghost btn--small" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            Back to top ↑
          </button>
        </div>
      </div>
      <div className="footer-legal">
        <Link to="/privacy">Privacy Policy</Link>
        <span>No cookies, no tracking. No personal data is collected, shared or sold.</span>
      </div>
    </footer>
  );
}
