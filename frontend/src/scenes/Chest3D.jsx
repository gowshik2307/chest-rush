import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_MAP_ID, getSquareByNumber } from '@shared/constants/board.js';
import { getTileTopY } from './Board3D';

export function Chest3D({ chestSquare, mapId = DEFAULT_MAP_ID, isWon = false }) {
  const chestGroupRef = useRef();
  const lidRef = useRef();
  const burstRef = useRef();
  const openProgress = useRef(0);
  const [relocating, setRelocating] = useState(false);
  const prevSquareRef = useRef(chestSquare);

  const square = useMemo(
    () => getSquareByNumber(chestSquare, mapId) || getSquareByNumber(50, mapId),
    [chestSquare, mapId]
  );

  const tileTop = getTileTopY(square);

  useEffect(() => {
    if (prevSquareRef.current !== chestSquare) {
      prevSquareRef.current = chestSquare;
      setRelocating(true);
      const t = setTimeout(() => setRelocating(false), 1400);
      return () => clearTimeout(t);
    }
  }, [chestSquare]);

  const burstParticles = useMemo(() => {
    return Array.from({ length: 16 }).map((_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      return {
        vx: Math.cos(angle) * (1.8 + (i % 3) * 0.6),
        vy: 2.2 + (i % 4) * 0.6,
        vz: Math.sin(angle) * (1.8 + (i % 3) * 0.6),
        color: i % 2 === 0 ? '#ffd166' : '#00e5ff',
      };
    });
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (chestGroupRef.current) {
      chestGroupRef.current.position.x = THREE.MathUtils.lerp(
        chestGroupRef.current.position.x,
        square.x,
        Math.min(1, delta * 8)
      );
      chestGroupRef.current.position.z = THREE.MathUtils.lerp(
        chestGroupRef.current.position.z,
        square.z,
        Math.min(1, delta * 8)
      );
      chestGroupRef.current.position.y = tileTop + 0.32 + Math.sin(t * 3.2) * 0.1;
      chestGroupRef.current.rotation.y = isWon ? t * 1.4 : Math.sin(t * 1.1) * 0.35;
      const targetScale = relocating ? 1.28 + Math.sin(t * 14) * 0.12 : 1.0;
      chestGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(chestGroupRef.current.scale.x, targetScale, delta * 8)
      );
    }

    if (lidRef.current) {
      const targetAngle = isWon ? -Math.PI * 0.62 : 0;
      openProgress.current = THREE.MathUtils.lerp(openProgress.current, targetAngle, delta * 5);
      lidRef.current.rotation.x = openProgress.current;
    }

    if (burstRef.current && isWon) {
      burstRef.current.children.forEach((child, idx) => {
        const p = burstParticles[idx];
        const age = (t * 1.3) % 1.4;
        child.position.set(p.vx * age, p.vy * age - 1.2 * age * age + 0.4, p.vz * age);
        const s = Math.max(0.05, 1 - age / 1.4);
        child.scale.setScalar(s);
      });
    }
  });

  return (
    <group ref={chestGroupRef} position={[square.x, tileTop + 0.32, square.z]}>
      <pointLight color="#ffb703" intensity={isWon ? 6 : 2.8} distance={7} />

      {relocating && (
        <mesh position={[0, 1.4, 0]}>
          <cylinderGeometry args={[0.4, 0.7, 3.2, 16, 1, true]} />
          <meshBasicMaterial color="#ffd166" transparent opacity={0.45} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Chest Base */}
      <mesh castShadow position={[0, 0, 0]}>
        <boxGeometry args={[0.88, 0.48, 0.62]} />
        <meshStandardMaterial color="#8d4916" roughness={0.5} metalness={0.15} />
      </mesh>

      {/* Gold Trim Bands */}
      <mesh position={[-0.28, 0, 0]}>
        <boxGeometry args={[0.1, 0.51, 0.65]} />
        <meshStandardMaterial color="#ffb703" metalness={0.75} roughness={0.22} />
      </mesh>
      <mesh position={[0.28, 0, 0]}>
        <boxGeometry args={[0.1, 0.51, 0.65]} />
        <meshStandardMaterial color="#ffb703" metalness={0.75} roughness={0.22} />
      </mesh>

      {/* Glowing Gold Treasure Inside */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.72, 0.18, 0.46]} />
        <meshStandardMaterial
          color="#ffd166"
          emissive="#ffb703"
          emissiveIntensity={isWon ? 1.8 : 0.7}
        />
      </mesh>

      {/* Hinged Lid */}
      <group ref={lidRef} position={[0, 0.24, -0.31]}>
        <mesh position={[0, 0.14, 0.31]} castShadow>
          <boxGeometry args={[0.9, 0.26, 0.64]} />
          <meshStandardMaterial color="#b45c1b" roughness={0.45} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.02, 0.64]}>
          <boxGeometry args={[0.18, 0.22, 0.06]} />
          <meshStandardMaterial
            color="#ffe066"
            emissive="#ffb703"
            emissiveIntensity={0.6}
            metalness={0.8}
          />
        </mesh>
      </group>

      {/* Orbiting Halo */}
      <mesh position={[0, 0.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.58, 0.035, 8, 24]} />
        <meshBasicMaterial color="#ffd166" transparent opacity={0.75} />
      </mesh>

      {/* Golden Victory Explosion Particles */}
      {isWon && (
        <group ref={burstRef}>
          {burstParticles.map((p, idx) => (
            <mesh key={idx}>
              <boxGeometry args={[0.16, 0.16, 0.16]} />
              <meshBasicMaterial color={p.color} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
