import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_MAP_ID, getSquareByNumber } from '@shared/constants/board.js';
import { getTileTopY } from './Board3D';

export function PowerUpEffects3D({ activeEffect, mapId = DEFAULT_MAP_ID }) {
  const groupRef = useRef();
  const startTimeRef = useRef(null);

  const coords = useMemo(() => {
    if (!activeEffect) return null;
    const fromSq = getSquareByNumber(activeEffect.fromSquare || 1, mapId) || getSquareByNumber(1, mapId);
    const toSq = getSquareByNumber(activeEffect.toSquare || 1, mapId) || getSquareByNumber(1, mapId);
    return {
      from: new THREE.Vector3(fromSq.x, getTileTopY(fromSq) + 0.7, fromSq.z),
      to: new THREE.Vector3(toSq.x, getTileTopY(toSq) + 0.55, toSq.z),
    };
  }, [activeEffect]);

  useFrame((state) => {
    if (!activeEffect || !coords || !groupRef.current) {
      startTimeRef.current = null;
      return;
    }
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.elapsedTime;
    }
    const elapsed = state.clock.elapsedTime - startTimeRef.current;
    const progress = Math.min(1, elapsed / 1.35);

    if (activeEffect.type === 'CANNON') {
      const ball = groupRef.current.getObjectByName('cannonball');
      const boom = groupRef.current.getObjectByName('explosion');
      if (ball && boom) {
        if (progress < 0.65) {
          const t = progress / 0.65;
          ball.visible = true;
          boom.visible = false;
          ball.position.lerpVectors(coords.from, coords.to, t);
          ball.position.y += Math.sin(t * Math.PI) * 3.8;
        } else {
          ball.visible = false;
          boom.visible = true;
          const bt = (progress - 0.65) / 0.35;
          boom.position.copy(coords.to);
          boom.scale.setScalar(0.6 + bt * 2.5);
        }
      }
    } else if (activeEffect.type === 'GUN') {
      const bolt = groupRef.current.getObjectByName('laser');
      if (bolt) {
        const t = Math.min(1, progress * 1.25);
        bolt.position.lerpVectors(coords.from, coords.to, t);
      }
    } else if (activeEffect.type === 'TAR_BARREL') {
      const barrel = groupRef.current.getObjectByName('barrel');
      const splat = groupRef.current.getObjectByName('splat');
      if (barrel && splat) {
        if (progress < 0.6) {
          const t = progress / 0.6;
          barrel.visible = true;
          splat.visible = false;
          barrel.position.set(coords.to.x, coords.to.y + (1 - t) * 6.8, coords.to.z);
          barrel.rotation.z = t * Math.PI * 2;
        } else {
          barrel.visible = false;
          splat.visible = true;
          const st = (progress - 0.6) / 0.4;
          splat.position.set(coords.to.x, coords.to.y - 0.2, coords.to.z);
          splat.scale.setScalar(0.5 + st * 1.9);
        }
      }
    } else if (activeEffect.type === 'MEDICINE') {
      const med = groupRef.current.getObjectByName('medicine');
      if (med) {
        med.position.set(coords.to.x, coords.to.y + progress * 1.8, coords.to.z);
        med.rotation.y = progress * Math.PI * 3;
      }
    }
  });

  if (!activeEffect || !coords) return null;

  return (
    <group ref={groupRef}>
      {activeEffect.type === 'CANNON' && (
        <>
          <mesh name="cannonball">
            <sphereGeometry args={[0.34, 16, 16]} />
            <meshStandardMaterial color="#1f2937" emissive="#ff3b5c" emissiveIntensity={0.8} />
          </mesh>
          <mesh name="explosion" visible={false}>
            <sphereGeometry args={[0.65, 16, 16]} />
            <meshBasicMaterial color="#ff9e00" transparent opacity={0.82} />
          </mesh>
        </>
      )}

      {activeEffect.type === 'GUN' && (
        <mesh name="laser">
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshBasicMaterial color="#00e5ff" />
        </mesh>
      )}

      {activeEffect.type === 'TAR_BARREL' && (
        <>
          <mesh name="barrel">
            <cylinderGeometry args={[0.36, 0.36, 0.75, 14]} />
            <meshStandardMaterial color="#3b0764" emissive="#aa00ff" emissiveIntensity={0.45} />
          </mesh>
          <mesh name="splat" visible={false} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.68, 16]} />
            <meshBasicMaterial color="#581c87" transparent opacity={0.85} />
          </mesh>
        </>
      )}

      {activeEffect.type === 'MEDICINE' && (
        <group name="medicine">
          <mesh>
            <boxGeometry args={[0.26, 0.78, 0.26]} />
            <meshBasicMaterial color="#00e676" />
          </mesh>
          <mesh>
            <boxGeometry args={[0.78, 0.26, 0.26]} />
            <meshBasicMaterial color="#00e676" />
          </mesh>
        </group>
      )}
    </group>
  );
}
