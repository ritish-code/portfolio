import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollState } from '../hooks/useSmoothScroll';

// The name is a static, crisp particle field: it assembles once, then scatters on scroll.
// No cursor repulsion or wobble, so every letter keeps its shape.
const vertex = /* glsl */ `
  attribute vec3 aTarget;
  attribute vec3 aScatter;
  attribute float aSeed;
  uniform float uForm;      // 0 = scattered, 1 = forms the name
  uniform float uPixel;
  varying float vSeed;
  varying float vMix;

  void main() {
    // particles arrive slightly staggered so the name "draws in" rather than pops
    float f = clamp(uForm * 1.25 - aSeed * 0.25, 0.0, 1.0);
    vec3 p = mix(aScatter, aTarget, f);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uPixel * mix(1.6, 1.0, f) * (10.0 / -mv.z);
    vSeed = aSeed;
    vMix = f;
  }
`;

const fragment = /* glsl */ `
  varying float vSeed;
  varying float vMix;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float a = smoothstep(0.5, 0.15, length(c));
    vec3 teal = vec3(0.37, 0.95, 0.84);
    vec3 violet = vec3(0.61, 0.48, 1.0);
    vec3 white = vec3(0.95, 0.95, 1.0);
    vec3 col = mix(mix(teal, violet, vSeed), white, 0.35 + (1.0 - vMix) * 0.4);
    gl_FragColor = vec4(col, a * (0.45 + 0.55 * vMix));
  }
`;

/** Sample the rendered text on an even grid so letter shapes (e.g. the R's bowl and leg) stay legible. */
function sampleText(text: string, maxCount: number, width: number): Float32Array {
  const W = 1600;
  const H = 300;
  const cvs = document.createElement('canvas');
  cvs.width = W;
  cvs.height = H;
  const ctx = cvs.getContext('2d', { willReadFrequently: true });
  if (!ctx) return new Float32Array(0);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 200px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(text, W / 2, H / 2);
  const data = ctx.getImageData(0, 0, W, H).data;

  const inside = (x: number, y: number): boolean => data[(y * W + x) * 4 + 3] > 140;
  let filled = 0;
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (inside(x, y)) filled++;
  // pick the grid step that lands closest to maxCount points (filled is counted at step 2)
  const step = Math.max(2, Math.round(2 * Math.sqrt(filled / maxCount)));

  const pts: number[] = [];
  for (let y = 0; y < H; y += step) {
    for (let x = (y / step) % 2 ? step / 2 : 0; x < W; x += step) {
      const xi = Math.floor(x);
      if (inside(xi, y)) pts.push(xi, y);
    }
  }
  const scale = width / W;
  const n = pts.length / 2;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    out[i * 3] = (pts[i * 2] - W / 2) * scale;
    out[i * 3 + 1] = -(pts[i * 2 + 1] - H / 2) * scale + 0.9;
    out[i * 3 + 2] = 0;
  }
  return out;
}

function NameParticles({ count, reduced }: { count: number; reduced: boolean }) {
  const { viewport } = useThree();
  const mat = useRef<THREE.ShaderMaterial>(null);
  const form = useRef(reduced ? 1 : 0);

  // Wait for the display font, otherwise the name is sampled from a fallback font.
  const [fontReady, setFontReady] = useState(false);
  useEffect(() => {
    let alive = true;
    document.fonts.load('700 200px "Space Grotesk"').catch(() => undefined).finally(() => alive && setFontReady(true));
    return () => { alive = false; };
  }, []);

  // Re-sample when the real viewport is known (first frame reports a tiny default size).
  const vw = Math.round(viewport.width * 4) / 4;
  const geometry = useMemo(() => {
    const textWidth = Math.min(vw * 0.88, 15);
    const target = sampleText('RITISH SHARMA', count, textWidth);
    const n = target.length / 3;
    const scatter = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      // scatter straight out towards/behind the camera (a depth burst, not an orbit)
      const tx = target[i * 3];
      const ty = target[i * 3 + 1];
      const spread = 2 + Math.random() * 6;
      scatter[i * 3] = tx * spread + (Math.random() - 0.5) * 6;
      scatter[i * 3 + 1] = ty * spread + (Math.random() - 0.5) * 6;
      scatter[i * 3 + 2] = -6 - Math.random() * 30;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(target, 3));
    g.setAttribute('aTarget', new THREE.BufferAttribute(target, 3));
    g.setAttribute('aScatter', new THREE.BufferAttribute(scatter, 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return g;
  }, [count, vw, fontReady]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(
    () => ({
      uForm: { value: form.current },
      uPixel: { value: Math.min(window.devicePixelRatio, 2) * 2.4 },
    }),
    [],
  );

  useFrame((state, dt) => {
    const m = mat.current;
    if (!m) return;
    // Intro: assemble over ~2s. Then scrolling the first ~10% of the page scatters it.
    const intro = reduced ? 1 : Math.min(state.clock.elapsedTime / 2, 1);
    const scrollOut = 1 - Math.min(scrollState.progress / 0.1, 1);
    const goal = easeInOut(intro) * scrollOut;
    form.current += (goal - form.current) * Math.min(dt * 4, 1);
    m.uniforms.uForm.value = form.current;
  });

  return (
    <points geometry={geometry}>
      <shaderMaterial
        ref={mat}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Stars({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 2] = -Math.random() * 60 - 5;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count]);

  useFrame(() => {
    const p = ref.current;
    if (!p) return;
    // fly forward through the field as the page scrolls
    p.position.z = scrollState.progress * 40;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial size={0.06} color="#cfd2ff" transparent opacity={0.7} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export default function Cosmos({ reduced, lite }: { reduced: boolean; lite: boolean }) {
  return (
    <Canvas
      className="bg-canvas"
      // R3F applies inline position:relative to its wrapper, so fixed positioning must be inline too.
      style={{ position: 'fixed', inset: 0, width: '100vw', height: '100lvh' }}
      dpr={[1, lite ? 1.5 : 2]}
      camera={{ position: [0, 0, 10], fov: 55 }}
      gl={{ antialias: false, powerPreference: 'high-performance' }}
      aria-hidden="true"
    >
      <Stars count={lite ? 700 : 1800} />
      <NameParticles count={lite ? 4500 : 9000} reduced={reduced} />
    </Canvas>
  );
}
