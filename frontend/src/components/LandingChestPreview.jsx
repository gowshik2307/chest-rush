import React, { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';

function SpinningChestAndBlocks() {
  const chestRef = useRef();
  const blocksRef = useRef();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (chestRef.current) {
      chestRef.current.rotation.y = t * 0.7;
      chestRef.current.position.y = Math.sin(t * 2) * 0.16;
    }
    if (blocksRef.current) {
      blocksRef.current.rotation.y = -t * 0.35;
    }
  });

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 6, 5]} intensity={1.5} />
      <pointLight position={[0, 1.5, 2]} color="#ffb703" intensity={2.5} />

      <group ref={chestRef}>
        <mesh position={[0, -0.15, 0]}>
          <boxGeometry args={[1.5, 0.85, 1.05]} />
          <meshStandardMaterial color="#9a5b13" roughness={0.45} />
        </mesh>
        <mesh position={[-0.45, -0.15, 0]}>
          <boxGeometry args={[0.16, 0.9, 1.1]} />
          <meshStandardMaterial color="#ffb703" metalness={0.75} roughness={0.2} />
        </mesh>
        <mesh position={[0.45, -0.15, 0]}>
          <boxGeometry args={[0.16, 0.9, 1.1]} />
          <meshStandardMaterial color="#ffb703" metalness={0.75} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.44, 0]}>
          <boxGeometry args={[1.54, 0.44, 1.08]} />
          <meshStandardMaterial color="#c97a16" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.25, 0.56]}>
          <boxGeometry args={[0.28, 0.32, 0.1]} />
          <meshStandardMaterial color="#ffe066" emissive="#ffb703" emissiveIntensity={0.6} />
        </mesh>
      </group>

      <group ref={blocksRef}>
        <mesh position={[-2.1, 0.8, -0.6]} rotation={[0.4, 0.5, 0]}>
          <boxGeometry args={[0.42, 0.42, 0.42]} />
          <meshStandardMaterial color="#00e5ff" emissive="#00e5ff" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[2.2, -0.4, -0.5]} rotation={[0.2, 0.8, 0.3]}>
          <boxGeometry args={[0.46, 0.46, 0.46]} />
          <meshStandardMaterial color="#ff2e63" emissive="#ff2e63" emissiveIntensity={0.45} />
        </mesh>
        <mesh position={[1.7, 1.1, 0.4]} rotation={[0.7, 0.2, 0]}>
          <boxGeometry args={[0.36, 0.36, 0.36]} />
          <meshStandardMaterial color="#b8ff00" emissive="#b8ff00" emissiveIntensity={0.45} />
        </mesh>
      </group>
    </>
  );
}

export function LandingChestPreview() {
  return (
    <div className="h-52 w-full sm:h-64">
      <Canvas camera={{ position: [0, 1.2, 4.4], fov: 42 }}>
        <SpinningChestAndBlocks />
      </Canvas>
    </div>
  );
}
