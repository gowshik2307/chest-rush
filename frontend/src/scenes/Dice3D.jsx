import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createDiceFaceTexture(value) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#0ea5e9';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 118, 118);

  const pipPositions = {
    1: [[64, 64]],
    2: [[36, 36], [92, 92]],
    3: [[36, 36], [64, 64], [92, 92]],
    4: [[36, 36], [92, 36], [36, 92], [92, 92]],
    5: [[36, 36], [92, 36], [64, 64], [36, 92], [92, 92]],
    6: [[36, 32], [92, 32], [36, 64], [92, 64], [36, 96], [92, 96]],
  };

  ctx.fillStyle = value === 1 ? '#e11d48' : '#0f172a';
  for (const [x, y] of pipPositions[value]) {
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// Target Euler angles so the rolled number faces the camera (+Z)
const FACE_ROTATIONS = {
  1: [0, -Math.PI / 2, 0], // +X face -> +Z
  2: [0, Math.PI / 2, 0],  // -X face -> +Z
  3: [Math.PI / 2, 0, 0],  // +Y face -> +Z
  4: [-Math.PI / 2, 0, 0], // -Y face -> +Z
  5: [0, 0, 0],            // +Z face -> +Z
  6: [0, Math.PI, 0],      // -Z face -> +Z
};

function DiceMesh({ value = 6, isRolling = false }) {
  const meshRef = useRef();

  const materials = useMemo(() => {
    // BoxGeometry face order: +X(1), -X(2), +Y(3), -Y(4), +Z(5), -Z(6)
    return [1, 2, 3, 4, 5, 6].map((num) => {
      return new THREE.MeshStandardMaterial({
        map: createDiceFaceTexture(num),
        roughness: 0.25,
        metalness: 0.1,
      });
    });
  }, []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    if (isRolling) {
      meshRef.current.rotation.x += delta * 14;
      meshRef.current.rotation.y += delta * 17;
      meshRef.current.rotation.z += delta * 9;
      meshRef.current.position.y = Math.abs(Math.sin(state.clock.elapsedTime * 12)) * 0.45;
    } else {
      const target = FACE_ROTATIONS[value] || FACE_ROTATIONS[5];
      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, target[0], delta * 10);
      meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, target[1], delta * 10);
      meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, target[2], delta * 10);
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, 0, delta * 10);
    }
  });

  return (
    <mesh ref={meshRef} material={materials} castShadow>
      <boxGeometry args={[1.6, 1.6, 1.6]} />
    </mesh>
  );
}

export function Dice3DWidget({ value = 6, isRolling = false }) {
  return (
    <div className="h-20 w-20 sm:h-24 sm:w-24">
      <Canvas camera={{ position: [0, 0.35, 3.3], fov: 42 }}>
        <ambientLight intensity={1.1} />
        <directionalLight position={[3, 4, 5]} intensity={1.5} />
        <pointLight position={[-3, -2, 3]} color="#00e5ff" intensity={1.2} />
        <DiceMesh value={value || 6} isRolling={isRolling} />
      </Canvas>
    </div>
  );
}
