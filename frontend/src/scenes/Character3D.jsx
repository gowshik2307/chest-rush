import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_MAP_ID, getSquareByNumber } from '@shared/constants/board.js';
import { AVATARS } from '@shared/constants/gameConfig.js';
import { getTileTopY } from './Board3D';

const SLOT_OFFSETS = [
  [-0.3, -0.3],
  [0.3, -0.3],
  [-0.3, 0.3],
  [0.3, 0.3],
];

function getSquareVector(squareNumber, slotIndex, totalOnTile, mapId = DEFAULT_MAP_ID) {
  const sq = getSquareByNumber(squareNumber, mapId) || getSquareByNumber(1, mapId);
  const topY = getTileTopY(sq);
  if (totalOnTile <= 1) {
    return new THREE.Vector3(sq.x, topY, sq.z);
  }
  const [ox, oz] = SLOT_OFFSETS[slotIndex % SLOT_OFFSETS.length];
  return new THREE.Vector3(sq.x + ox, topY, sq.z + oz);
}

export function Character3D({
  player,
  mapId = DEFAULT_MAP_ID,
  lastMovement = null,
  slotIndexOnTile = 0,
  totalOnTile = 1,
  isCurrentTurn = false,
  isTargetable = false,
  onSelectTarget = null,
  justHit = false,
  justRespawned = false,
}) {
  const groupRef = useRef();
  const avatarMeta = useMemo(
    () => AVATARS.find((a) => a.id === player.avatar) || AVATARS[0],
    [player.avatar]
  );

  const [hovered, setHovered] = useState(false);

  const finalTarget = useMemo(
    () => getSquareVector(player.position, slotIndexOnTile, totalOnTile, mapId),
    [player.position, slotIndexOnTile, totalOnTile, mapId]
  );

  // Refs for glitch-free, non-teleporting step-by-step hopping
  const stepQueueRef = useRef([]);
  const lastMovementTsRef = useRef(0);
  const lastPositionRef = useRef(player.position);
  const currentPosRef = useRef(finalTarget.clone());
  const hopFromRef = useRef(finalTarget.clone());
  const hopToRef = useRef(finalTarget.clone());
  const hopProgressRef = useRef(1);

  // useLayoutEffect runs synchronously before paint / requestAnimationFrame so useFrame never teleports first!
  useLayoutEffect(() => {
    const isNewMovementForMe =
      lastMovement &&
      lastMovement.playerId === player.id &&
      lastMovement.timestamp !== lastMovementTsRef.current &&
      Array.isArray(lastMovement.steps) &&
      lastMovement.steps.length > 0;

    if (isNewMovementForMe) {
      lastMovementTsRef.current = lastMovement.timestamp;
      lastPositionRef.current = player.position;

      const waypoints = lastMovement.steps.map((sqNum, idx) =>
        idx === lastMovement.steps.length - 1
          ? finalTarget.clone()
          : getSquareVector(sqNum, 0, 1, mapId)
      );
      stepQueueRef.current = waypoints;
      hopFromRef.current = currentPosRef.current.clone();
      hopToRef.current = stepQueueRef.current.shift();
      hopProgressRef.current = 0;
      return;
    }

    // Position changed without a dice roll (e.g. eliminated & respawned at Square 1)
    if (player.position !== lastPositionRef.current) {
      lastPositionRef.current = player.position;
      stepQueueRef.current = [];
      hopFromRef.current = currentPosRef.current.clone();
      hopToRef.current = finalTarget.clone();
      hopProgressRef.current = 0;
      return;
    }

    // Only slot offset changed on the same tile while stationary
    if (stepQueueRef.current.length === 0 && hopProgressRef.current >= 1) {
      if (currentPosRef.current.distanceTo(finalTarget) > 0.04) {
        hopFromRef.current = currentPosRef.current.clone();
        hopToRef.current = finalTarget.clone();
        hopProgressRef.current = 0;
      }
    } else if (stepQueueRef.current.length > 0) {
      // Keep the final waypoint updated with the latest slot offset without restarting hops
      stepQueueRef.current[stepQueueRef.current.length - 1] = finalTarget.clone();
    } else if (hopProgressRef.current < 1) {
      // Currently on final hop -> update destination slot smoothly
      hopToRef.current = finalTarget.clone();
    }
  }, [player.id, player.position, lastMovement, finalTarget, mapId]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;

    // Deliberate, readable step-by-step hop (~1.85 hops/sec = ~0.54s per square)
    if (hopProgressRef.current < 1) {
      hopProgressRef.current = Math.min(1, hopProgressRef.current + delta * 1.85);
      const t = hopProgressRef.current;
      currentPosRef.current.lerpVectors(hopFromRef.current, hopToRef.current, t);
      const jumpArc = Math.sin(t * Math.PI) * 0.65;

      groupRef.current.position.set(
        currentPosRef.current.x,
        currentPosRef.current.y + jumpArc,
        currentPosRef.current.z
      );

      if (t >= 1) {
        currentPosRef.current.copy(hopToRef.current);
        if (stepQueueRef.current.length > 0) {
          hopFromRef.current = hopToRef.current.clone();
          hopToRef.current = stepQueueRef.current.shift();
          hopProgressRef.current = 0;
        }
      }
    } else {
      const idleBob = isCurrentTurn ? Math.sin(state.clock.elapsedTime * 4.5) * 0.08 + 0.08 : 0;
      const hitShake = justHit ? Math.sin(state.clock.elapsedTime * 48) * 0.14 : 0;
      groupRef.current.position.set(
        currentPosRef.current.x + hitShake,
        currentPosRef.current.y + idleBob,
        currentPosRef.current.z
      );
    }

    if (isCurrentTurn) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 2) * 0.28;
    } else {
      groupRef.current.rotation.y *= 0.9;
    }
  });

  const bodyColor = justHit ? '#ffffff' : avatarMeta.color;
  const secondaryColor = avatarMeta.secondaryColor;

  return (
    <group
      ref={groupRef}
      position={[currentPosRef.current.x, currentPosRef.current.y, currentPosRef.current.z]}
      onClick={(e) => {
        if (isTargetable && onSelectTarget) {
          e.stopPropagation();
          onSelectTarget(player.id);
        }
      }}
      onPointerOver={() => isTargetable && setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      {(isCurrentTurn || isTargetable) && (
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.56, 24]} />
          <meshBasicMaterial
            color={isTargetable ? (hovered ? '#ffea00' : '#ff2e63') : '#00e5ff'}
            transparent
            opacity={0.95}
          />
        </mesh>
      )}

      {justRespawned && (
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 1.8, 16, 1, true]} />
          <meshBasicMaterial color="#00e5ff" transparent opacity={0.35} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Feet */}
      <mesh position={[-0.14, 0.1, 0]} castShadow>
        <boxGeometry args={[0.18, 0.2, 0.26]} />
        <meshStandardMaterial color={secondaryColor} roughness={0.5} />
      </mesh>
      <mesh position={[0.14, 0.1, 0]} castShadow>
        <boxGeometry args={[0.18, 0.2, 0.26]} />
        <meshStandardMaterial color={secondaryColor} roughness={0.5} />
      </mesh>

      {/* Torso */}
      <mesh position={[0, 0.44, 0]} castShadow>
        <boxGeometry args={[0.46, 0.48, 0.34]} />
        <meshStandardMaterial color={bodyColor} roughness={0.35} metalness={0.25} />
      </mesh>

      {/* Arms */}
      <mesh position={[-0.32, 0.44, 0]} castShadow>
        <boxGeometry args={[0.14, 0.36, 0.18]} />
        <meshStandardMaterial color={secondaryColor} roughness={0.4} />
      </mesh>
      <mesh position={[0.32, 0.44, 0]} castShadow>
        <boxGeometry args={[0.14, 0.36, 0.18]} />
        <meshStandardMaterial color={secondaryColor} roughness={0.4} />
      </mesh>

      {/* Head */}
      <mesh position={[0, 0.86, 0]} castShadow>
        <boxGeometry args={[0.42, 0.38, 0.38]} />
        <meshStandardMaterial color={bodyColor} roughness={0.3} metalness={0.2} />
      </mesh>

      {/* Retro Arcade Visor */}
      <mesh position={[0, 0.88, 0.19]}>
        <boxGeometry args={[0.32, 0.12, 0.04]} />
        <meshStandardMaterial
          color={avatarMeta.visorColor}
          emissive={avatarMeta.visorColor}
          emissiveIntensity={0.65}
        />
      </mesh>

      {avatarMeta.shape === 'knight' && (
        <mesh position={[0, 1.13, 0]} castShadow>
          <boxGeometry args={[0.1, 0.18, 0.32]} />
          <meshStandardMaterial color="#ffea00" emissive="#ffea00" emissiveIntensity={0.3} />
        </mesh>
      )}
      {avatarMeta.shape === 'commando' && (
        <mesh position={[0, 0.98, 0]} castShadow>
          <boxGeometry args={[0.46, 0.09, 0.42]} />
          <meshStandardMaterial color="#ffea00" />
        </mesh>
      )}
      {avatarMeta.shape === 'bandit' && (
        <mesh position={[0, 0.48, -0.22]} castShadow>
          <boxGeometry args={[0.28, 0.34, 0.14]} />
          <meshStandardMaterial color="#ff00aa" />
        </mesh>
      )}
      {avatarMeta.shape === 'raider' && (
        <mesh position={[0, 1.12, 0]} castShadow>
          <coneGeometry args={[0.2, 0.22, 4]} />
          <meshStandardMaterial color="#ffffff" metalness={0.6} roughness={0.2} />
        </mesh>
      )}

      {/* Minimal, transparent, vertically staggered name tag so squares behind are never hidden */}
      <Html
        position={[0, 1.32 + slotIndexOnTile * 0.24, 0]}
        center
        distanceFactor={9.5}
        zIndexRange={[5, 0]}
      >
        <div
          className={`pointer-events-none select-none whitespace-nowrap text-center transition-opacity ${
            isCurrentTurn || isTargetable ? 'opacity-100' : 'opacity-80'
          }`}
        >
          <span
            className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-extrabold tracking-wide text-white"
            style={{
              backgroundColor: isTargetable
                ? 'rgba(159, 18, 57, 0.88)'
                : isCurrentTurn
                  ? 'rgba(8, 51, 68, 0.85)'
                  : 'rgba(9, 11, 26, 0.45)',
              textShadow: '0 1px 3px rgba(0,0,0,0.95)',
              border: isCurrentTurn ? `1px solid ${avatarMeta.color}` : 'none',
            }}
          >
            <span
              className="inline-block h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: avatarMeta.color }}
            />
            {player.username}
          </span>
        </div>
      </Html>
    </group>
  );
}
