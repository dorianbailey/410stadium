import { Anchor } from './ScreenAnchors';
import { CONTEXT } from './geometry/site';
import { EXPANSION_RESERVE } from './layout';

interface Label {
  text: string;
  pos: [number, number, number];
  kind: 'site' | 'existing' | 'note' | 'warn';
}

const LABELS: Label[] = [
  { text: 'Proposed stadium · Behrend Fields, northwestern campus (schematic placement)', pos: [0, 30, -20], kind: 'site' },
  { text: 'Existing Track & Field, south of the stadium (protected)', pos: [CONTEXT.track.x, 6, CONTEXT.track.z], kind: 'existing' },
  { text: 'Bayfront Connector (north)', pos: [120, 4, CONTEXT.road.z], kind: 'existing' },
  { text: 'Adjacent intramural fields (protected)', pos: [152, 4, 40], kind: 'existing' },
  { text: 'Campus path → Track & Field / main campus', pos: [-62, 3, 120], kind: 'existing' },
  { text: 'Toward Junker Center & the separate Soccer/Lacrosse Stadium (east) — not this site', pos: [230, 4, 64], kind: 'note' },
];

/** DOM labels for the schematic campus context (rendered in the viewer overlay). */
export function ContextLabels({ show, expansion }: { show: boolean; expansion: boolean }) {
  if (!show) return null;
  return (
    <div className="anchor-layer" aria-label="Site labels">
      {LABELS.map((l) => (
        <Anchor key={l.text} id={`ctx:${l.text}`} position={l.pos} className={`map-label map-label--${l.kind}`}>
          <span>{l.text}</span>
        </Anchor>
      ))}
      {expansion && (
        <Anchor id="ctx:expansion" position={[(EXPANSION_RESERVE[0] + EXPANSION_RESERVE[2]) / 2, 8, (EXPANSION_RESERVE[1] + EXPANSION_RESERVE[3]) / 2]} className="map-label map-label--warn">
          <span>Future expansion reserve — not included in $43.5M; subject to approval and future funding</span>
        </Anchor>
      )}
    </div>
  );
}
