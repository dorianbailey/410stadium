// Original canvas-generated textures (no external images, fonts or logos).

import * as THREE from 'three';
import { FIELD, FOOTBALL } from '../layout';

const FONT = 'Inter, "Segoe UI", Helvetica, Arial, sans-serif';

function canvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTex(c: HTMLCanvasElement, repeat = false): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.needsUpdate = true;
  return t;
}

/**
 * Floor finish that repeats every `size` meters (UVs on floor planes are world meters): a light
 * base color with faint mottling and white joints, so walls and columns read clearly against it.
 */
export function floorTexture(base: string, joint: string, size: number, jointM = 0.04, seed = 7): THREE.CanvasTexture {
  const px = 256;
  const [c, g] = canvas(px, px);
  g.fillStyle = base;
  g.fillRect(0, 0, px, px);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.04 + rnd() * 0.05})` : `rgba(20,50,90,${0.02 + rnd() * 0.03})`;
    const r = 2 + rnd() * 6;
    g.fillRect(rnd() * px, rnd() * px, r, r);
  }
  const j = Math.max(2, (jointM / size) * px);
  g.fillStyle = joint;
  // half a joint on each edge so neighbouring repeats form one full joint
  g.fillRect(0, 0, px, j / 2);
  g.fillRect(0, px - j / 2, px, j / 2);
  g.fillRect(0, 0, j / 2, px);
  g.fillRect(px - j / 2, 0, j / 2, px);
  const t = toTex(c, true);
  t.repeat.set(1 / size, 1 / size);
  return t;
}

export interface SignOpts {
  bg?: string;
  fg?: string;
  sub?: string;
  subColor?: string;
  w?: number;
  h?: number;
  size?: number;
  align?: CanvasTextAlign;
  border?: string;
  arrow?: 'left' | 'right' | 'up' | 'none';
  weight?: number;
}

export function signTexture(text: string, o: SignOpts = {}): THREE.CanvasTexture {
  const w = o.w ?? 512;
  const h = o.h ?? 128;
  const [c, g] = canvas(w, h);
  g.fillStyle = o.bg ?? '#041e42';
  g.fillRect(0, 0, w, h);
  if (o.border) {
    g.strokeStyle = o.border;
    g.lineWidth = Math.max(4, h * 0.04);
    g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth);
  }
  g.fillStyle = o.fg ?? '#ffffff';
  const size = o.size ?? Math.round(h * (o.sub ? 0.42 : 0.55));
  g.font = `${o.weight ?? 700} ${size}px ${FONT}`;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = 'middle';
  const x = o.align === 'left' ? h * 0.35 : w / 2;
  let label = text;
  if (o.arrow === 'left') label = '← ' + text;
  if (o.arrow === 'right') label = text + ' →';
  if (o.arrow === 'up') label = '↑ ' + text;
  g.fillText(label, x, o.sub ? h * 0.38 : h / 2, w * 0.94);
  if (o.sub) {
    g.fillStyle = o.subColor ?? '#9fc0e8';
    g.font = `500 ${Math.round(h * 0.22)}px ${FONT}`;
    g.fillText(o.sub, x, h * 0.75, w * 0.94);
  }
  return toTex(c);
}

/**
 * Field: football is the primary layout (white yard lines, hash marks, numbers, navy end zones
 * lettered BEHREND, an original midfield mark) with soccer lines in yellow. Original lettering
 * in a system font — no university logos or mascots.
 */
export function fieldTexture(): THREE.CanvasTexture {
  const [x0, z0, x1, z1] = FIELD.surf;
  const W = x1 - x0; // 76 m
  const L = z1 - z0; // 117 m
  const ppm = 20;
  const [c, g] = canvas(Math.round(W * ppm), Math.round(L * ppm));
  const X = (x: number) => (x - x0) * ppm;
  const Z = (z: number) => (z - z0) * ppm;
  const F = FOOTBALL;
  const yd = F.yd;
  g.fillStyle = '#2f6f3a';
  g.fillRect(0, 0, c.width, c.height);
  // Mowing-style stripes every 5 yards between the goal lines
  for (let i = 0; i < 20; i++) {
    g.fillStyle = i % 2 ? '#3d8b3f' : '#45964a';
    g.fillRect(0, Z(-F.goalZ + i * 5 * yd), c.width, 5 * yd * ppm + 1);
  }
  // End zones
  const NAVY = '#14315e';
  for (const s of [-1, 1]) {
    const za = Math.min(s * F.goalZ, s * F.endZ);
    g.fillStyle = NAVY;
    g.fillRect(X(-F.halfW), Z(za), F.halfW * 2 * ppm, (F.endZ - F.goalZ) * ppm);
    // BEHREND, readable from the field looking into each end zone
    g.save();
    g.translate(X(0), Z(s * (F.goalZ + F.endZ) / 2));
    g.rotate(s < 0 ? 0 : Math.PI);
    g.fillStyle = '#ffffff';
    g.font = `900 ${5.2 * ppm}px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('BEHREND', 0, 0.2 * ppm, 38 * ppm);
    g.restore();
  }
  const stroke = (w: number, color: string) => {
    g.strokeStyle = color;
    g.fillStyle = color;
    g.lineWidth = w * ppm;
  };
  const seg = (ax: number, az: number, bx: number, bz: number) => {
    g.beginPath();
    g.moveTo(X(ax), Z(az));
    g.lineTo(X(bx), Z(bz));
    g.stroke();
  };
  // ---- Soccer (yellow), drawn first so football lines sit on top where they coincide
  const Y = '#f4cf3a';
  stroke(0.1, Y);
  const hw = FIELD.pitchW / 2;
  const hl = FIELD.pitchL / 2;
  g.strokeRect(X(-hw), Z(-hl), FIELD.pitchW * ppm, FIELD.pitchL * ppm);
  g.beginPath();
  g.arc(X(0), Z(0), 9.15 * ppm, 0, Math.PI * 2);
  g.stroke();
  for (const s of [-1, 1]) {
    const gz = s * hl;
    g.strokeRect(X(-20.16), Math.min(Z(gz), Z(gz - s * 16.5)), 40.32 * ppm, 16.5 * ppm);
    g.strokeRect(X(-9.16), Math.min(Z(gz), Z(gz - s * 5.5)), 18.32 * ppm, 5.5 * ppm);
    g.beginPath();
    g.arc(X(0), Z(gz - s * 11), 0.22 * ppm, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    const a0 = s < 0 ? Math.PI * 0.2 : Math.PI * 1.2;
    g.arc(X(0), Z(gz - s * 11), 9.15 * ppm, a0, a0 + Math.PI * 0.6);
    g.stroke();
  }
  // ---- Football (white)
  stroke(0.15, '#ffffff');
  g.strokeRect(X(-F.halfW), Z(-F.endZ), F.halfW * 2 * ppm, F.endZ * 2 * ppm); // sidelines and end lines
  for (let k = -50; k <= 50; k += 5) {
    stroke(Math.abs(k) === 50 ? 0.2 : 0.1, '#ffffff'); // goal lines are wider
    seg(-F.halfW, k * yd, F.halfW, k * yd);
  }
  // One-yard ticks: at both hash marks and inside each sideline
  stroke(0.1, '#ffffff');
  for (let k = -49; k <= 49; k++) {
    if (k % 5 === 0) continue;
    const z = k * yd;
    for (const sx of [-1, 1]) {
      seg(sx * (F.hashX - 0.6), z, sx * F.hashX, z);
      seg(sx * (F.halfW - 0.1), z, sx * (F.halfW - 0.7), z);
    }
  }
  // Try marks
  for (const s of [-1, 1]) seg(-0.3, s * (F.goalZ - 3 * yd), 0.3, s * (F.goalZ - 3 * yd));
  // Yard numbers: tops toward the nearest sideline; arrows point to the nearer goal line
  g.font = `700 ${1.83 * ppm}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const numX = F.halfW - 8.23 - 0.92; // number centers (tops 9 yd from the sideline)
  for (let k = -40; k <= 40; k += 10) {
    const label = String(50 - Math.abs(k));
    const z = k * yd;
    for (const sx of [-1, 1]) {
      g.save();
      g.translate(X(sx * numX), Z(z));
      g.rotate(sx > 0 ? Math.PI / 2 : -Math.PI / 2);
      g.fillStyle = '#ffffff';
      g.fillText(label[0], -0.75 * ppm, 0);
      g.fillText(label[1] ?? '', 0.75 * ppm, 0);
      g.restore();
      if (k !== 0) {
        // small arrow beside the number, pointing toward the nearer goal line
        const dir = Math.sign(k);
        const az = z + dir * 1.75;
        g.beginPath();
        g.moveTo(X(sx * (numX + 0.0)), Z(az + dir * 0.45));
        g.lineTo(X(sx * (numX - 0.3)), Z(az));
        g.lineTo(X(sx * (numX + 0.3)), Z(az));
        g.closePath();
        g.fill();
      }
    }
  }
  // ---- Original midfield mark (lettering only; no logos or mascots)
  g.save();
  g.translate(X(0), Z(0));
  g.beginPath();
  g.arc(0, 0, 5.4 * ppm, 0, Math.PI * 2);
  g.fillStyle = NAVY;
  g.fill();
  g.lineWidth = 0.35 * ppm;
  g.strokeStyle = '#ffffff';
  g.stroke();
  g.beginPath();
  g.arc(0, 0, 4.7 * ppm, 0, Math.PI * 2);
  g.lineWidth = 0.08 * ppm;
  g.stroke();
  g.rotate(Math.PI / 2); // reads upright from the west (home) grandstand and press box
  g.fillStyle = '#ffffff';
  g.font = `900 ${2.1 * ppm}px ${FONT}`;
  g.fillText('BEHREND', 0, -0.35 * ppm, 8.6 * ppm);
  g.font = `700 ${0.75 * ppm}px ${FONT}`;
  g.fillText('STADIUM', 0, 1.55 * ppm, 6 * ppm);
  g.restore();
  return toTex(c);
}

export function scoreboardTexture(on: boolean): THREE.CanvasTexture {
  const [c, g] = canvas(1024, 440);
  g.fillStyle = '#0c1522';
  g.fillRect(0, 0, 1024, 440);
  g.fillStyle = '#041e42';
  g.fillRect(0, 0, 1024, 96);
  g.fillStyle = '#fff';
  g.font = `800 58px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('BEHREND STADIUM', 512, 50);
  g.font = `700 40px ${FONT}`;
  g.fillStyle = on ? '#cfe3ff' : '#4a5a6e';
  g.fillText('HOME', 230, 150);
  g.fillText('VISITOR', 794, 150);
  g.fillText('PERIOD', 512, 150);
  g.font = `800 140px ${FONT}`;
  g.fillStyle = on ? '#ffcc4d' : '#2a3442';
  g.fillText('0', 230, 280);
  g.fillText('0', 794, 280);
  g.font = `800 96px ${FONT}`;
  g.fillStyle = on ? '#ff6b4a' : '#2a3442';
  g.fillText('00:00', 512, 280);
  g.font = `500 28px ${FONT}`;
  g.fillStyle = on ? '#9fb6d0' : '#334050';
  g.fillText('Illustrative display — concept model', 512, 400);
  return toTex(c);
}

export function recognitionWallTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(2400, 400);
  g.fillStyle = '#041e42';
  g.fillRect(0, 0, 2400, 400);
  g.fillStyle = '#ffffff';
  g.font = `800 86px ${FONT}`;
  g.textBaseline = 'middle';
  g.fillText('BEHREND ATHLETICS', 60, 80);
  g.fillStyle = '#9fc0e8';
  g.font = `500 34px ${FONT}`;
  g.fillText('Recognition wall — panels reserved for the university to complete', 60, 150);
  const n = 8;
  const pw = (2400 - 120 - (n - 1) * 24) / n;
  for (let i = 0; i < n; i++) {
    const x = 60 + i * (pw + 24);
    g.fillStyle = '#1d3d70';
    g.fillRect(x, 200, pw, 170);
    g.strokeStyle = '#1d65a6';
    g.lineWidth = 4;
    g.strokeRect(x, 200, pw, 170);
    g.fillStyle = '#cfe0f5';
    g.font = `700 30px ${FONT}`;
    g.fillText(`Panel ${i + 1}`, x + 22, 240);
    g.font = `400 24px ${FONT}`;
    g.fillStyle = '#9fb6d0';
    g.fillText('Content to be supplied', x + 22, 285);
    g.fillText('by Penn State Behrend', x + 22, 318);
  }
  // timeline rule
  g.fillStyle = '#1d65a6';
  g.fillRect(60, 188, 2280, 4);
  return toTex(c);
}

export function menuBoardTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(1024, 256);
  g.fillStyle = '#1b222c';
  g.fillRect(0, 0, 1024, 256);
  const cols = ['HOT FOOD', 'SNACKS', 'DRINKS', 'GAME DAY'];
  cols.forEach((t, i) => {
    const x = 20 + i * 252;
    g.fillStyle = i % 2 ? '#1d65a6' : '#1d3d70';
    g.fillRect(x, 20, 232, 216);
    g.fillStyle = '#fff';
    g.font = `800 34px ${FONT}`;
    g.textAlign = 'center';
    g.fillText(t, x + 116, 70);
    g.font = `400 22px ${FONT}`;
    g.fillStyle = '#cfe0f5';
    g.fillText('Illustrative', x + 116, 130);
    g.fillText('category only', x + 116, 162);
  });
  return toTex(c);
}

export function whiteboardTexture(title: string): THREE.CanvasTexture {
  const [c, g] = canvas(512, 256);
  g.fillStyle = '#fbfbfb';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#9aa3ab';
  g.lineWidth = 10;
  g.strokeRect(5, 5, 502, 246);
  g.fillStyle = '#1d3d70';
  g.font = `700 30px ${FONT}`;
  g.fillText(title, 24, 46);
  g.strokeStyle = '#1d65a6';
  g.lineWidth = 3;
  // simple formation diagram: circles and arrows (generic)
  const pts = [[120, 150], [200, 110], [200, 190], [300, 150], [380, 100], [380, 200]];
  for (const [x, y] of pts) {
    g.beginPath();
    g.arc(x, y, 12, 0, Math.PI * 2);
    g.stroke();
  }
  g.strokeStyle = '#c8322b';
  g.beginPath();
  g.moveTo(140, 150);
  g.lineTo(280, 150);
  g.stroke();
  return toTex(c);
}

export function lockerWallTexture(text: string, bg: string): THREE.CanvasTexture {
  return signTexture(text, { bg, fg: '#ffffff', w: 1024, h: 160, size: 96, weight: 800 });
}

export function bannerTexture(): THREE.CanvasTexture {
  return signTexture('BEHREND STADIUM', { bg: '#041e42', fg: '#ffffff', sub: 'Independent academic concept', w: 1024, h: 200 });
}

export function scaleBarTexture(): THREE.CanvasTexture {
  const [c, g] = canvas(1024, 128);
  g.clearRect(0, 0, 1024, 128);
  g.fillStyle = 'rgba(4,30,66,0.85)';
  g.fillRect(0, 40, 1024, 48);
  for (let i = 0; i < 5; i++) {
    g.fillStyle = i % 2 ? '#ffffff' : '#1d65a6';
    g.fillRect(12 + i * 200, 52, 200, 24);
  }
  g.fillStyle = '#fff';
  g.font = `700 30px ${FONT}`;
  g.fillText('0', 6, 30);
  g.fillText('50 m', 940, 30);
  return toTex(c);
}
