import { useEffect, useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

export interface LightingProps {
  month: number; // 1–12
  condition: 'clear' | 'overcast' | 'snow' | 'storm' | 'rain';
  shadows: boolean;
}

const SKY: Record<LightingProps['condition'], [string, string, string]> = {
  clear: ['#3d74b8', '#cfe3f5', '#e9f1f8'],
  overcast: ['#7f8c99', '#c6cdd4', '#d8dde2'],
  snow: ['#9aa5b1', '#dfe4ea', '#e9edf1'],
  storm: ['#7c8794', '#c9d0d7', '#d5dbe1'],
  rain: ['#5f6b78', '#a9b2bb', '#bcc4cc'],
};

/** Sun, sky dome, hemisphere fill and fog tuned to month and simulated condition. */
export function SceneLighting({ month, condition, shadows }: LightingProps) {
  const { scene } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying vec3 vP; void main(){ float h = vP.y; vec3 c = h > 0.0 ? mix(mid, top, pow(h, 0.6)) : mix(mid, bottom, min(1.0, -h * 4.0)); gl_FragColor = vec4(c, 1.0); }',
      }),
    [],
  );

  useEffect(() => {
    const [top, mid, bottom] = SKY[condition];
    skyMat.uniforms.top.value.set(top);
    skyMat.uniforms.mid.value.set(mid);
    skyMat.uniforms.bottom.value.set(bottom);
    const fogColor = new THREE.Color(mid);
    const dense = condition === 'storm' ? 0.0024 : condition === 'snow' ? 0.0013 : condition === 'rain' ? 0.0013 : condition === 'overcast' ? 0.0009 : 0.0006;
    scene.fog = new THREE.FogExp2(fogColor, dense);
    // Sun elevation: low in winter, high in summer (illustrative, not an ephemeris)
    const season = Math.cos(((month - 6.5) / 12) * Math.PI * 2); // +1 midsummer, -1 midwinter
    const elev = THREE.MathUtils.degToRad(42 + season * 20);
    const az = THREE.MathUtils.degToRad(200);
    const r = 260;
    if (sun.current) {
      sun.current.position.set(Math.sin(az) * Math.cos(elev) * r, Math.sin(elev) * r, Math.cos(az) * Math.cos(elev) * r);
      sun.current.intensity = condition === 'clear' ? 2.6 : condition === 'overcast' ? 1.25 : condition === 'rain' ? 1.0 : 1.1;
      sun.current.color.set(condition === 'clear' ? (season < 0 ? '#fff1dc' : '#fffaf0') : '#e8eef5');
    }
    if (hemi.current) {
      hemi.current.intensity = condition === 'clear' ? 1.0 : 1.35;
      hemi.current.color.set(condition === 'clear' ? '#dbe9ff' : '#e6ebf0');
      hemi.current.groundColor.set(month <= 3 || month === 12 ? '#8d8a80' : '#6f7a58');
    }
    return () => {
      scene.fog = null;
    };
  }, [month, condition, scene, skyMat]);

  return (
    <>
      <mesh material={skyMat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[2600, 32, 16]} />
      </mesh>
      <hemisphereLight ref={hemi} args={['#dbe9ff', '#6f7a58', 1]} />
      <ambientLight intensity={0.35} />
      <directionalLight
        ref={sun}
        castShadow={shadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-140}
        shadow-camera-right={140}
        shadow-camera-top={140}
        shadow-camera-bottom={-140}
        shadow-camera-near={10}
        shadow-camera-far={700}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
    </>
  );
}
