// Original canvas-generated textures (no external images, fonts or logos).

import * as THREE from 'three';
import { FIELD } from '../layout';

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

/** Field: turf stripes + soccer (white) and lacrosse-compatible (light blue) markings. */
export function fieldTexture(): THREE.CanvasTexture {
  const [x0, z0, x1, z1] = FIELD.surf;
  const W = x1 - x0; // 76 m
  const L = z1 - z0; // 117 m
  const ppm = 16;
  const [c, g] = canvas(Math.round(W * ppm), Math.round(L * ppm));
  const X = (x: number) => (x - x0) * ppm;
  const Z = (z: number) => (z - z0) * ppm;
  g.fillStyle = '#2f6f3a';
  g.fillRect(0, 0, c.width, c.height);
  const stripes = 14;
  const sl = FIELD.pitchL / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? '#3d8b3f' : '#45964a';
    g.fillRect(X(-FIELD.pitchW / 2), Z(-FIELD.pitchL / 2 + i * sl), FIELD.pitchW * ppm, sl * ppm + 1);
  }
  const line = (w: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = w * ppm;
  };
  const hw = FIELD.pitchW / 2;
  const hl = FIELD.pitchL / 2;
  // Lacrosse-compatible lines (illustrative): 110 × 60 yd ≈ 100.6 × 54.9 m
  line(0.1, '#a8d4ff');
  const lw = 54.9 / 2;
  const ll = 100.6 / 2;
  g.strokeRect(X(-lw), Z(-ll), lw * 2 * ppm, ll * 2 * ppm);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(X(-lw), Z(s * 18.3));
    g.lineTo(X(lw), Z(s * 18.3));
    g.stroke();
    g.beginPath();
    g.arc(X(0), Z(s * (ll - 13.7)), 2.74 * ppm, 0, Math.PI * 2);
    g.stroke();
  }
  // Soccer lines
  line(0.12, '#ffffff');
  g.strokeRect(X(-hw), Z(-hl), FIELD.pitchW * ppm, FIELD.pitchL * ppm);
  g.beginPath();
  g.moveTo(X(-hw), Z(0));
  g.lineTo(X(hw), Z(0));
  g.stroke();
  g.beginPath();
  g.arc(X(0), Z(0), 9.15 * ppm, 0, Math.PI * 2);
  g.stroke();
  for (const s of [-1, 1]) {
    const gz = s * hl;
    g.strokeRect(X(-20.16), Math.min(Z(gz), Z(gz - s * 16.5)), 40.32 * ppm, 16.5 * ppm);
    g.strokeRect(X(-9.16), Math.min(Z(gz), Z(gz - s * 5.5)), 18.32 * ppm, 5.5 * ppm);
    g.beginPath();
    g.arc(X(0), Z(gz - s * 11), 0.25 * ppm, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.fill();
    g.beginPath();
    const a0 = s < 0 ? Math.PI * 0.2 : Math.PI * 1.2;
    g.arc(X(0), Z(gz - s * 11), 9.15 * ppm, a0, a0 + Math.PI * 0.6);
    g.stroke();
  }
  g.beginPath();
  g.arc(X(0), Z(0), 0.25 * ppm, 0, Math.PI * 2);
  g.fill();
  // Subtle wordmark in the runoff (original text, no logo)
  g.save();
  g.translate(X(hw + 2), Z(0));
  g.rotate(Math.PI / 2);
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.font = `800 ${2.2 * ppm}px ${FONT}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('BEHREND', 0, 0);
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
