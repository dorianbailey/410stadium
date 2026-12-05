import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { getModel } from './ModelPrimitive';
import type { StadiumModel } from './StadiumModel';
import { ViewerFallback } from './ViewerFallback';

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function usePrefersReducedMotion(): boolean {
  const [v, setV] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!m) return;
    const on = () => setV(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return !!v;
}

export function isLowPower(): boolean {
  const coarse = window.matchMedia?.('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  return coarse || cores <= 4;
}

interface Props {
  label: string;
  mode: 'timeline' | 'tour';
  className?: string;
  children: (model: StadiumModel) => ReactNode; // scene content (inside Canvas)
  overlay?: ReactNode; // DOM overlay (outside Canvas)
  containerRef?: React.RefObject<HTMLDivElement | null>;
  onReady?: () => void;
}

/** Canvas host with WebGL detection, context-loss fallback, loading state and adaptive quality. */
export function ViewerShell({ label, mode, className, children, overlay, containerRef, onReady }: Props) {
  const [webgl] = useState(hasWebGL);
  const [lost, setLost] = useState(false);
  const [model, setModel] = useState<StadiumModel | null>(null);
  const [status, setStatus] = useState('Loading 3D engine…');
  const [ready, setReady] = useState(false);
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, isLowPower() ? 1.25 : 1.75));
  const [attempt, setAttempt] = useState(0);
  const localRef = useRef<HTMLDivElement>(null);
  const ref = containerRef ?? localRef;
  const lowPower = isLowPower();

  useEffect(() => {
    if (!webgl || lost) return;
    let alive = true;
    setStatus('Generating stadium model…');
    const t = setTimeout(() => {
      getModel()
        .then((m) => {
          if (!alive) return;
          setStatus('Rendering…');
          setModel(m);
        })
        .catch((e) => {
          console.error(e);
          if (alive) setLost(true);
        });
    }, 30);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [webgl, lost, attempt]);

  const onCreated = useCallback(
    ({ gl }: { gl: THREE.WebGLRenderer }) => {
      gl.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        setLost(true);
      });
      gl.domElement.setAttribute('aria-label', label);
      gl.domElement.setAttribute('role', 'img');
    },
    [label],
  );

  if (!webgl || lost) {
    return (
      <div className={`viewer ${className ?? ''}`} ref={ref}>
        <ViewerFallback
          mode={mode}
          reason={!webgl ? 'WebGL is not available in this browser.' : 'The 3D view stopped (graphics context lost).'}
          onRetry={
            webgl
              ? () => {
                  setLost(false);
                  setReady(false);
                  setAttempt((a) => a + 1);
                }
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <div className={`viewer ${className ?? ''}`} ref={ref} data-ready={ready ? 'true' : 'false'} data-testid="viewer">
      <Canvas
        key={attempt}
        className="viewer-canvas"
        shadows={!lowPower}
        dpr={dpr}
        camera={{ fov: 50, near: 0.8, far: 5000, position: [150, 92, 168] }}
        gl={{ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }}
        onCreated={onCreated}
        frameloop="always"
      >
        <PerformanceMonitor onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))} onIncline={() => setDpr((d) => Math.min(isLowPower() ? 1.25 : 1.75, d + 0.25))} />
        <AdaptiveDpr pixelated={false} />
        {model && children(model)}
        {model && <ReadySignal onReady={() => {
          setReady(true);
          onReady?.();
        }} />}
      </Canvas>
      {!ready && (
        <div className="viewer-loading" role="status" aria-live="polite">
          <div className="spinner" aria-hidden="true" />
          <span>{status}</span>
        </div>
      )}
      {ready && overlay}
    </div>
  );
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    frames.current++;
    if (frames.current > 2) {
      done.current = true;
      onReady();
    }
  });
  return null;
}
