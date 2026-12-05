// Precipitation particles. Flakes/drops are discarded inside building footprints below roof
// height, so no snow appears in enclosed rooms.

import * as THREE from 'three';
import { mulberry32 } from '../../domain/rng';
import { CORE_TOWER, ESB, PRESS, ROOF_Y, TW, TUNNEL_EXT, WSB, type Rect } from '../layout';

const SHELTERS: [Rect, number][] = [
  [WSB, ROOF_Y + 0.2],
  [TW, ROOF_Y + 0.2],
  [ESB, ROOF_Y + 0.2],
  [[-60, -28.6, -39.4, 28.6], 9.6], // west stand + concourse below the seating
  [[39.4, -28.6, 60, 28.6], 9.6],
  [PRESS, 13.6],
  [CORE_TOWER, 13.8],
  [TUNNEL_EXT, 3.5],
];

export function makePrecipitation(kind: 'snow' | 'rain', count: number): THREE.Points | THREE.LineSegments {
  const area = 300;
  const H = 70;
  const r = mulberry32(kind === 'snow' ? 11 : 13);
  const rnd = (n: number) => r() * n;
  if (kind === 'snow') {
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = rnd(area) - area / 2;
      pos[i * 3 + 1] = rnd(H);
      pos[i * 3 + 2] = rnd(area) - area / 2;
      seed[i] = r();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 2.2 },
        uSize: { value: 0.35 },
        uOpacity: { value: 0.9 },
        uCenter: { value: new THREE.Vector3() },
        uRects: { value: SHELTERS.map(([r]) => new THREE.Vector4(...r)) },
        uTops: { value: SHELTERS.map(([, h]) => h) },
      },
      vertexShader: `
        uniform float uTime; uniform float uSpeed; uniform float uSize; uniform vec3 uCenter;
        uniform vec4 uRects[${SHELTERS.length}]; uniform float uTops[${SHELTERS.length}];
        attribute float aSeed; varying float vHide;
        void main() {
          vec3 p = position;
          p.y = mod(p.y - uTime * uSpeed * (0.7 + aSeed * 0.6), ${H.toFixed(1)});
          p.x += sin(uTime * 0.7 + aSeed * 31.0) * 0.9 + uCenter.x;
          p.z += cos(uTime * 0.5 + aSeed * 17.0) * 0.9 + uCenter.z;
          p.x = uCenter.x + mod(p.x - uCenter.x + ${area / 2}.0, ${area}.0) - ${area / 2}.0;
          p.z = uCenter.z + mod(p.z - uCenter.z + ${area / 2}.0, ${area}.0) - ${area / 2}.0;
          vHide = 0.0;
          for (int i = 0; i < ${SHELTERS.length}; i++) {
            vec4 r = uRects[i];
            if (p.x > r.x && p.x < r.z && p.z > r.y && p.z < r.w && p.y < uTops[i]) vHide = 1.0;
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = uSize * (420.0 / max(1.0, -mv.z));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform float uOpacity; varying float vHide;
        void main() {
          if (vHide > 0.5) discard;
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          gl_FragColor = vec4(1.0, 1.0, 1.0, uOpacity * smoothstep(0.5, 0.15, d));
        }`,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    pts.name = 'snowfall';
    return pts;
  }
  const pos = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const x = rnd(area) - area / 2;
    const y = rnd(H);
    const z = rnd(area) - area / 2;
    pos.set([x, y, z, x + 0.05, y + 1.0, z], i * 6);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: 22 },
      uCenter: { value: new THREE.Vector3() },
      uOpacity: { value: 0.35 },
      uSize: { value: 1 },
      uRects: { value: SHELTERS.map(([r]) => new THREE.Vector4(...r)) },
      uTops: { value: SHELTERS.map(([, h]) => h) },
    },
    vertexShader: `
      uniform float uTime; uniform float uSpeed; uniform vec3 uCenter;
      uniform vec4 uRects[${SHELTERS.length}]; uniform float uTops[${SHELTERS.length}];
      varying float vHide;
      void main() {
        vec3 p = position;
        float base = floor(float(gl_VertexID) / 2.0);
        p.y = mod(p.y - uTime * uSpeed + base * 0.37, ${H.toFixed(1)});
        p.x += uCenter.x; p.z += uCenter.z;
        vHide = 0.0;
        for (int i = 0; i < ${SHELTERS.length}; i++) {
          vec4 r = uRects[i];
          if (p.x > r.x && p.x < r.z && p.z > r.y && p.z < r.w && p.y < uTops[i]) vHide = 1.0;
        }
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform float uOpacity; varying float vHide; void main(){ if (vHide > 0.5) discard; gl_FragColor = vec4(0.75, 0.82, 0.9, uOpacity); }`,
  });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.name = 'rainfall';
  return lines;
}

export { SHELTERS };
