import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { geoEquirectangular, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import landTopo from 'world-atlas/land-110m.json';

// Airtel Africa's 14 operating countries.
const countries: { name: string; lat: number; lon: number }[] = [
  { name: 'Nigeria', lat: 9.1, lon: 8.7 },
  { name: 'Niger', lat: 17.6, lon: 8.1 },
  { name: 'Chad', lat: 15.45, lon: 18.7 },
  { name: 'Gabon', lat: -0.8, lon: 11.6 },
  { name: 'Congo B', lat: -0.23, lon: 15.8 },
  { name: 'DRC', lat: -4.0, lon: 21.8 },
  { name: 'Uganda', lat: 1.37, lon: 32.3 },
  { name: 'Kenya', lat: -0.02, lon: 37.9 },
  { name: 'Rwanda', lat: -1.94, lon: 29.9 },
  { name: 'Tanzania', lat: -6.4, lon: 34.9 },
  { name: 'Malawi', lat: -13.25, lon: 34.3 },
  { name: 'Zambia', lat: -13.1, lon: 27.8 },
  { name: 'Madagascar', lat: -18.8, lon: 46.9 },
  { name: 'Seychelles', lat: -4.68, lon: 55.5 },
];

const R = 2;
const MAP_W = 720;
const MAP_H = 360;

function toVec(lat: number, lon: number, r = R): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

/** Rasterise the world's land outline once into an equirectangular alpha mask. */
function buildLandMask(): Uint8ClampedArray | null {
  const cvs = document.createElement('canvas');
  cvs.width = MAP_W;
  cvs.height = MAP_H;
  const ctx = cvs.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const topo = landTopo as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land);
  const projection = geoEquirectangular().scale(MAP_W / (2 * Math.PI)).translate([MAP_W / 2, MAP_H / 2]);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  geoPath(projection, ctx)(land);
  ctx.fill();
  return ctx.getImageData(0, 0, MAP_W, MAP_H).data;
}

function isLand(mask: Uint8ClampedArray, lat: number, lon: number): boolean {
  const x = Math.min(MAP_W - 1, Math.max(0, Math.floor(((lon + 180) / 360) * MAP_W)));
  const y = Math.min(MAP_H - 1, Math.max(0, Math.floor(((90 - lat) / 180) * MAP_H)));
  return mask[(y * MAP_W + x) * 4 + 3] > 100;
}

function useDotGeometries(): { land: THREE.BufferGeometry; ocean: THREE.BufferGeometry } {
  return useMemo(() => {
    const mask = buildLandMask();
    const n = 14000;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const land: number[] = [];
    const ocean: number[] = [];
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2;
      const rad = Math.sqrt(1 - y * y);
      const t = golden * i;
      const x = Math.cos(t) * rad;
      const z = Math.sin(t) * rad;
      const lat = 90 - THREE.MathUtils.radToDeg(Math.acos(y));
      const lon = THREE.MathUtils.radToDeg(Math.atan2(z, -x)) - 180;
      const lonN = ((lon + 540) % 360) - 180;
      const onLand = mask ? isLand(mask, lat, lonN) : false;
      (onLand ? land : ocean).push(x * R, y * R, z * R);
    }
    const mk = (arr: number[]): THREE.BufferGeometry => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arr), 3));
      return g;
    };
    // only every 3rd ocean dot, as a faint grid hint
    return { land: mk(land), ocean: mk(ocean.filter((_, k) => Math.floor(k / 3) % 3 === 0)) };
  }, []);
}

function Sphere({ lit }: { lit: number }) {
  const group = useRef<THREE.Group>(null);
  const centre = toVec(4, 22);
  const baseYaw = -Math.atan2(centre.x, centre.z);
  const dots = useDotGeometries();
  const pins = useMemo(() => countries.map((c) => toVec(c.lat, c.lon, R * 1.012)), []);

  useEffect(() => () => { dots.land.dispose(); dots.ocean.dispose(); }, [dots]);

  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    g.rotation.y = baseYaw + Math.sin(state.clock.elapsedTime * 0.2) * 0.45;
    g.rotation.x = 0.1;
  });

  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[R * 0.99, 64, 64]} />
        <meshBasicMaterial color="#121317" />
      </mesh>
      <points geometry={dots.ocean}>
        <pointsMaterial size={0.012} color="#2c2f37" sizeAttenuation />
      </points>
      <points geometry={dots.land}>
        <pointsMaterial size={0.028} color="#cfc9b8" sizeAttenuation />
      </points>
      {pins.map((p, i) => <Pin key={countries[i].name} pos={p} on={i < lit} />)}
    </group>
  );
}

function Pin({ pos, on }: { pos: THREE.Vector3; on: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  const normal = useMemo(() => pos.clone().normalize(), [pos]);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal), [normal]);
  // Cylinders are built along +Y, so the beam needs its own Y→normal rotation.
  const beamQuat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal), [normal]);
  const beam = useMemo(() => pos.clone().add(normal.clone().multiplyScalar(0.11)), [pos, normal]);

  useFrame((state) => {
    const r = ring.current;
    if (!r) return;
    const t = (state.clock.elapsedTime * 0.7 + pos.x) % 1;
    r.scale.setScalar(on ? 1 + t * 2.4 : 0.001);
    (r.material as THREE.MeshBasicMaterial).opacity = on ? 0.85 * (1 - t) : 0;
  });

  return (
    <group>
      <mesh position={pos}>
        <sphereGeometry args={[on ? 0.035 : 0.02, 12, 12]} />
        <meshBasicMaterial color={on ? '#c8f03c' : '#3a3d45'} />
      </mesh>
      {on && (
        <mesh position={beam} quaternion={beamQuat}>
          <cylinderGeometry args={[0.005, 0.005, 0.22, 6]} />
          <meshBasicMaterial color="#c8f03c" transparent opacity={0.7} />
        </mesh>
      )}
      <mesh ref={ring} position={pos} quaternion={quat}>
        <ringGeometry args={[0.04, 0.052, 32]} />
        <meshBasicMaterial color="#c8f03c" transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

export default function Globe({ reduced }: { reduced: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState(reduced ? countries.length : 0);

  useEffect(() => {
    if (reduced) return;
    const el = wrap.current;
    if (!el) return;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = window.setInterval(() => {
        setLit((n) => {
          if (n + 1 >= countries.length) window.clearInterval(timer);
          return Math.min(n + 1, countries.length);
        });
      }, 160);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); window.clearInterval(timer); };
  }, [reduced]);

  return (
    <div ref={wrap} className="globe">
      <div className="globe-canvas" aria-hidden="true">
        <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 5.6], fov: 40 }} frameloop={reduced ? 'demand' : 'always'}>
          <Sphere lit={lit} />
        </Canvas>
      </div>
      <ul className="globe-list mono" aria-label="Countries served">
        {countries.map((c, i) => (
          <li key={c.name} className={i < lit ? 'on' : ''}>{c.name}</li>
        ))}
      </ul>
    </div>
  );
}
