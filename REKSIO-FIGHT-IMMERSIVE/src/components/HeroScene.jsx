import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float } from '@react-three/drei';
import * as THREE from 'three';

function Embers({ count = 180 }) {
  const points = useRef(null);
  const { positions, speeds, phases } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 4;
      speeds[i] = 0.12 + Math.random() * 0.48;
      phases[i] = Math.random() * Math.PI * 2;
    }
    return { positions, speeds, phases };
  }, [count]);

  useFrame((state, delta) => {
    if (!points.current) return;
    const attribute = points.current.geometry.attributes.position;
    for (let i = 0; i < count; i += 1) {
      let y = attribute.getY(i) + speeds[i] * delta;
      if (y > 2.7) y = -2.7;
      const x = attribute.getX(i) + Math.sin(state.clock.elapsedTime * 0.18 + phases[i]) * delta * 0.045;
      attribute.setY(i, y);
      attribute.setX(i, x);
    }
    attribute.needsUpdate = true;
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#ff7449"
        size={0.035}
        sizeAttenuation
        transparent
        opacity={0.78}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function Rope({ position, size, red = false }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={red ? '#e93848' : '#dfc0a8'} emissive={red ? '#6f111d' : '#2b1714'} emissiveIntensity={0.55} roughness={0.34} metalness={0.6} />
    </mesh>
  );
}

function FightRing() {
  const ring = useRef(null);
  useFrame((state) => {
    if (!ring.current) return;
    ring.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.12) * 0.16;
    ring.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.16) * 0.025;
  });

  const posts = [-1, 1].flatMap((x) => [-1, 1].map((z) => [x * 1.58, 0.02, z * 1.16]));
  const ropeLevels = [-0.26, 0.08, 0.42, 0.76];

  return (
    <group ref={ring} position={[0.62, -0.22, 0]} rotation={[-0.12, -0.2, -0.05]}>
      <Float speed={0.48} rotationIntensity={0.035} floatIntensity={0.12}>
        <mesh position={[0, -0.35, 0]}>
          <boxGeometry args={[3.5, 0.12, 2.7]} />
          <meshStandardMaterial color="#171116" metalness={0.42} roughness={0.62} transparent opacity={0.88} />
        </mesh>
        {posts.map((position, index) => (
          <mesh key={`post-${index}`} position={[position[0], position[1], position[2]]}>
            <cylinderGeometry args={[0.05, 0.075, 1.75, 8]} />
            <meshStandardMaterial color={index % 2 ? '#d7c1a0' : '#e93848'} emissive={index % 2 ? '#20120d' : '#60101c'} emissiveIntensity={0.8} metalness={0.7} roughness={0.27} />
          </mesh>
        ))}
        {ropeLevels.map((y, index) => (
          <group key={`rope-${index}`}>
            <Rope position={[0, y, -1.17]} size={[3.18, 0.027, 0.027]} red={index === 1 || index === 3} />
            <Rope position={[0, y, 1.17]} size={[3.18, 0.027, 0.027]} red={index === 1 || index === 3} />
            <Rope position={[-1.58, y, 0]} size={[0.027, 0.027, 2.34]} red={index === 1 || index === 3} />
            <Rope position={[1.58, y, 0]} size={[0.027, 0.027, 2.34]} red={index === 1 || index === 3} />
          </group>
        ))}
        <Rope position={[0, -0.26, -1.34]} size={[3.52, 0.04, 0.04]} red />
        <Rope position={[0, -0.26, 1.34]} size={[3.52, 0.04, 0.04]} red />
        <Rope position={[-1.75, -0.26, 0]} size={[0.04, 0.04, 2.72]} red />
        <Rope position={[1.75, -0.26, 0]} size={[0.04, 0.04, 2.72]} red />
      </Float>
    </group>
  );
}

function Scene() {
  const group = useRef(null);
  useFrame((state) => {
    if (!group.current) return;
    group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.09) * 0.045;
  });
  return (
    <group ref={group}>
      <ambientLight intensity={0.85} />
      <pointLight position={[2.2, 3.4, 4]} intensity={21} color="#ff554c" />
      <pointLight position={[-3.3, 1.5, -2]} intensity={8} color="#ffbd82" />
      <FightRing />
      <Embers />
    </group>
  );
}

export default function HeroScene() {
  const host = useRef(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!host.current) return undefined;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const compact = window.matchMedia('(max-width: 760px)');
    let visible = false;
    const sync = () => setActive(visible && !motion.matches && !compact.matches && document.visibilityState === 'visible');
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    }, { threshold: 0.02 });
    observer.observe(host.current);
    const onPreference = () => sync();
    const onVisibility = () => sync();
    motion.addEventListener?.('change', onPreference);
    compact.addEventListener?.('change', onPreference);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      motion.removeEventListener?.('change', onPreference);
      compact.removeEventListener?.('change', onPreference);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="hero-scene-host" ref={host} aria-hidden="true">
      {active && (
        <Canvas
          dpr={[1, 1.4]}
          camera={{ position: [0, 2.2, 7], fov: 38 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
          frameloop="always"
        >
          <Scene />
        </Canvas>
      )}
    </div>
  );
}
