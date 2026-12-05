import { useState, type ReactNode } from 'react';

interface Props {
  northRef: React.RefObject<HTMLDivElement | null>;
  chip?: ReactNode;
  onFullscreen?: () => void;
  fullscreen?: boolean;
  engageOverlay?: ReactNode;
  legend?: boolean;
  children?: ReactNode;
  before?: ReactNode;
}

/** Low-chrome heads-up display: concept label, date chip, north arrow, legend, fullscreen. */
export function ViewerHUD({ northRef, chip, onFullscreen, fullscreen, engageOverlay, legend = true, children, before }: Props) {
  const [legendOpen, setLegendOpen] = useState(false);
  return (
    <div className="hud">
      {before}
      <div className="hud-concept" aria-hidden="true">
        <span className="hide-narrow">Independent academic concept · not an official JE Dunn or Penn State project</span>
        <span className="show-narrow">Academic concept · not official</span>
      </div>
      {chip && <div className="hud-chip">{chip}</div>}
      <div className="hud-north" title="North arrow (model north = up the field toward the Bayfront Connector)">
        <div ref={northRef} className="north-needle" aria-hidden="true">
          <svg viewBox="0 0 40 40" width="40" height="40">
            <circle cx="20" cy="20" r="18" fill="rgba(4,30,66,.85)" stroke="#fff" strokeWidth="1.5" />
            <path d="M20 5 L26 22 L20 19 L14 22 Z" fill="#fff" />
            <path d="M20 35 L26 22 L20 25 L14 22 Z" fill="#7f97b8" />
            <text x="20" y="13.5" textAnchor="middle" fontSize="7" fontWeight="800" fill="#041e42">N</text>
          </svg>
        </div>
        <span className="visually-hidden">North arrow</span>
      </div>
      <div className="hud-tools">
        {legend && (
          <button className="hud-btn" aria-expanded={legendOpen} onClick={() => setLegendOpen((o) => !o)}>
            Legend
          </button>
        )}
        {onFullscreen && (
          <button className="hud-btn" onClick={onFullscreen} aria-pressed={fullscreen}>
            {fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          </button>
        )}
      </div>
      {legendOpen && (
        <div className="hud-legend" role="region" aria-label="Map legend">
          <ul>
            <li><i style={{ background: '#79a356' }} /> Existing fields & campus context (protected, schematic)</li>
            <li><i style={{ background: '#1d3d70' }} /> Proposed permanent construction</li>
            <li><i style={{ background: '#f1a623' }} /> Active installation front / temporary works</li>
            <li><i style={{ background: '#6fb0ff' }} /> Design preview (not yet built)</li>
            <li><i className="dash" /> Construction work limits</li>
            <li><i style={{ background: '#e2a516' }} /> Construction equipment (illustrative)</li>
          </ul>
          <p>Model north points up the field (−Z). Site placement and orientation are schematic until georeferenced against the team blueprint.</p>
        </div>
      )}
      {children}
      {engageOverlay}
    </div>
  );
}
