import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

/** The final proposal's closing paragraph, word for word. */
export const CLOSING_COPY =
  'JE Dunn is the right fit for Penn State Behrend because we bring proven university stadium experience, an established cost-control process, and a quality program that addresses construction risks before they affect the university. Our $43.5 million proposal provides the required facility while remaining $1.5 million below the maximum budget. With the scope and financial concerns addressed, we ask Penn State Behrend to accept this final proposal, sign the revised agreement, and authorize JE Dunn to proceed.';

/** Direct close. The accept button is a classroom demonstration: no submission, no data collected. */
export function FinalClose({ headingId = 'close-h', showReview = true }: { headingId?: string; showReview?: boolean }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const back = opener.current;
    dialog.current?.querySelector<HTMLElement>('button')?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', k);
    return () => {
      window.removeEventListener('keydown', k);
      back?.focus();
    };
  }, [open]);
  return (
    <div className="close-block">
      <p className="eyebrow" style={{ color: '#8fb6e6' }}>Final proposal</p>
      <h2 id={headingId}>JE Dunn is the right partner to build Behrend&apos;s stadium.</h2>
      <p>{CLOSING_COPY}</p>
      <div className="close-actions">
        {showReview && (
          <Link className="btn btn--accent" to="/proposal">
            Review final proposal
          </Link>
        )}
        <button ref={opener} className="btn" onClick={() => setOpen(true)}>
          Accept the proposal (classroom demonstration)
        </button>
      </div>
      {open && (
        <div className="modal-backdrop" role="presentation" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="accept-h" ref={dialog}>
            <div className="demo-banner">Classroom demonstration only — nothing is submitted, signed or recorded.</div>
            <h2 id="accept-h">Proposal accepted (demonstration)</h2>
            <p>
              In this classroom exercise, Penn State Behrend accepts JE Dunn&apos;s final proposal: a fixed proposed price of $43,500,000 with full payment due upon signing, a project period of January 2027 through December 2030 with a target opening in Fall 2030,
              and the original one-year correction period, system commissioning, seasonal tuning and facility staff training provisions.
            </p>
            <p className="small muted">
              This is not a real transaction or executed agreement. No personal data, signature or payment is collected, and no confirmation email is sent.
            </p>
            <div className="close-actions" style={{ marginTop: 12 }}>
              <button className="btn btn--primary" onClick={() => setOpen(false)}>Close</button>
              <Link className="btn" to="/proposal" onClick={() => setOpen(false)}>Print the proposal summary</Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
