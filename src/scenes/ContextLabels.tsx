import { Anchor } from './ScreenAnchors';
import { CONTEXT } from './geometry/site';
import { EXPANSION_RESERVE } from './layout';

interface Label {
  text: string;
  pos: [number, number, number];
  kind: 'site' | 'existing' | 'note' | 'warn';
  title?: string;
}

const LABELS: Label[] = [
  { text: 'Behrend Fields · proposed stadium', title: 'Northwestern side of campus — schematic placement', pos: [0, 30, -20], kind: 'site' },
  { text: 'Track & Field (existing)', title: 'Existing track and field facility, south of the stadium — protected', pos: [CONTEXT.track.x, 6, CONTEXT.track.z], kind: 'existing' },
  { text: 'Bayfront Connector', title: 'North of the site', pos: [120, 4, CONTEXT.road.z], kind: 'existing' },
  { text: 'Intramural fields', title: 'Adjacent fields — protected', pos: [152, 4, 40], kind: 'existing' },
  { text: 'Path to main campus', title: 'Campus path toward Track & Field and the main campus', pos: [-62, 3, 120], kind: 'existing' },
  { text: 'Soccer/Lacrosse Stadium (east) — not this site', title: 'Separate existing stadium near the Junker Center', pos: [230, 4, 64], kind: 'note' },
];

/**
 * DOM labels for the schematic campus context (rendered in the viewer overlay).
 * `siteLabel` controls the "Behrend Fields · proposed stadium" tag: the construction
 * view leaves it out (the stadium is already the subject on screen); the tour keeps it.
 */
export function ContextLabels({ show, expansion, siteLabel = true }: { show: boolean; expansion: boolean; siteLabel?: boolean }) {
  if (!show) return null;
  const labels = siteLabel ? LABELS : LABELS.filter((l) => l.kind !== 'site');
  return (
    <div className="anchor-layer" role="group" aria-label="Site labels">
      {labels.map((l) => (
        <Anchor key={l.text} id={`ctx:${l.text}`} position={l.pos} className={`map-label map-label--${l.kind}`} priority={l.kind === 'site' ? 1.5 : 1}>
          <span title={l.title}>{l.text}</span>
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
