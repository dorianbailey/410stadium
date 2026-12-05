import { useEffect, useRef, useState } from 'react';
import { FIELD, LIGHT_TOWERS, PLAZA, rooms, surfaces, TW, WSB, ESB, PRESS, CORE_TOWER, type Level, type Rect } from '../../scenes/layout';
import { tourStops } from '../../scenes/tourStops';
import { livePose, useTour } from '../../state/viewerState';
import { tourBus } from './tourBus';

const VB: Rect = [-82, -64, 72, 62]; // x0, z0, x1, z1 shown

function R({ r, cls, title }: { r: Rect; cls: string; title?: string }) {
  return (
    <rect x={r[0]} y={r[1]} width={r[2] - r[0]} height={r[3] - r[1]} className={cls}>
      {title && <title>{title}</title>}
    </rect>
  );
}

/** Floor-plan mini-map derived from layout.ts (the same data that builds the model). */
export function MiniMap() {
  const t = useTour();
  const [floor, setFloor] = useState<Level | 'auto'>('auto');
  const [open, setOpen] = useState(() => typeof window === 'undefined' || !window.matchMedia('(max-width: 860px)').matches);
  const marker = useRef<SVGGElement>(null);
  const shown: Level = floor === 'auto' ? t.level : floor;

  useEffect(() => {
    let id = 0;
    const loop = () => {
      if (marker.current) {
        const deg = (-livePose.yaw * 180) / Math.PI;
        marker.current.setAttribute('transform', `translate(${livePose.x} ${livePose.z}) rotate(${deg})`);
        marker.current.style.display = livePose.eye ? '' : 'none';
        if (floor === 'auto' && livePose.level !== useTour.getState().level) useTour.setState({ level: livePose.level });
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [floor]);

  return (
    <div className={`minimap ${open ? '' : 'minimap--closed'}`} aria-label="Floor plan mini-map">
      <button className="minimap-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? 'Hide map' : 'Map'}
      </button>
      <svg viewBox={`${VB[0]} ${VB[1]} ${VB[2] - VB[0]} ${VB[3] - VB[1]}`} role="img" aria-label={`Mini-map, ${shown} level. North is up.`}>
        <style>{`
          .mm-field{fill:#3f8a3e} .mm-pitch{fill:none;stroke:#fff;stroke-width:.5}
          .mm-bldg{fill:#d6dce3;stroke:#8a95a3;stroke-width:.3} .mm-room{fill:#eef2f5;stroke:#5a6779;stroke-width:.35}
          .mm-room.ath{fill:#dbe6f5} .mm-room.pub{fill:#f3f0e6} .mm-room.ops{fill:#e5e5e0} .mm-room.media{fill:#e6eef8}
          .mm-stand{fill:#9fb0c4} .mm-walk{fill:#1d65a6;opacity:.55} .mm-plaza{fill:#d8d2c4}
          .mm-dim{opacity:.35}
          .mm-stop{fill:#041e42;stroke:#fff;stroke-width:.6;cursor:pointer} .mm-stop.cur{fill:#f0a830}
        `}</style>
        <R r={PLAZA} cls="mm-plaza" />
        <R r={FIELD.surf} cls="mm-field" />
        <rect x={-34} y={-52.5} width={68} height={105} className="mm-pitch" />
        <g className={shown === 'ground' ? '' : 'mm-dim'}>
          {[WSB, TW, ESB].map((b, i) => <R key={i} r={b} cls="mm-bldg" />)}
          <R r={[-59.6, -28.6, -39.4, 28.6]} cls="mm-stand" />
          <R r={[39.4, -28.6, 59.6, 28.6]} cls="mm-stand" />
          {shown === 'ground' &&
            rooms
              .filter((r) => r.level === 'ground')
              .map((r) => <R key={r.id} r={r.rect} title={r.name} cls={`mm-room ${r.zone === 'athletic' ? 'ath' : r.zone === 'operations' ? 'ops' : 'pub'}`} />)}
        </g>
        {shown === 'stands' && surfaces.map((s) => <R key={s.id} r={s.rect} cls="mm-walk" title={s.id} />)}
        {shown === 'press' && (
          <>
            <R r={PRESS} cls="mm-bldg" />
            <R r={CORE_TOWER} cls="mm-bldg" />
            {rooms.filter((r) => r.level === 'press').map((r) => <R key={r.id} r={r.rect} title={r.name} cls="mm-room media" />)}
          </>
        )}
        {LIGHT_TOWERS.map(([x, z], i) => <circle key={i} cx={x} cy={z} r={1.4} fill="#8a95a3" />)}
        {tourStops
          .filter((s) => s.floor === shown || shown === 'ground')
          .map((s, i) => (
            <circle key={s.id} cx={s.position[0]} cy={s.position[2]} r={2.2} className={`mm-stop ${t.stopId === s.id ? 'cur' : ''}`} onClick={() => tourBus.goTo(s.id)}>
              <title>{`${tourStops.indexOf(s) + 1}. ${s.name}`}</title>
              {i < 0 && null}
            </circle>
          ))}
        <g ref={marker} style={{ display: 'none' }}>
          <path d="M0 -4.5 L3 3 L0 1.5 L-3 3 Z" fill="#c8322b" stroke="#fff" strokeWidth=".6" />
        </g>
        <text x={VB[0] + 3} y={VB[1] + 7} fontSize="6" fontWeight="800" fill="#041e42">N ↑</text>
      </svg>
      <div className="floors" role="group" aria-label="Mini-map floor">
        {(['auto', 'ground', 'stands', 'press'] as const).map((f) => (
          <button key={f} aria-pressed={floor === f} onClick={() => setFloor(f)}>
            {f === 'auto' ? 'Auto' : f === 'ground' ? 'Ground' : f === 'stands' ? 'Stands' : 'Press'}
          </button>
        ))}
      </div>
    </div>
  );
}
