import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { DEFAULT_MAP_ID, getMapMeta } from '@shared/constants/board.js';
import { Board3D } from './Board3D';
import { Character3D } from './Character3D';
import { Chest3D } from './Chest3D';
import { PowerUpEffects3D } from './PowerUpEffects3D';

function FloatingPixelBlocks() {
  const groupRef = useRef();
  const blocks = useMemo(
    () => [
      { pos: [-14, 3.2, 6], color: '#00e5ff', scale: 0.7 },
      { pos: [14, 4.0, -5], color: '#ff2e63', scale: 0.85 },
      { pos: [-13, 4.8, -9], color: '#ffb703', scale: 0.75 },
      { pos: [13, 2.8, 7], color: '#b8ff00', scale: 0.65 },
      { pos: [0, 5.4, -13.5], color: '#aa00ff', scale: 0.9 },
    ],
    []
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.children.forEach((child, idx) => {
      child.rotation.x = t * 0.4 + idx;
      child.rotation.y = t * 0.6 + idx;
      child.position.y = blocks[idx].pos[1] + Math.sin(t * 1.4 + idx) * 0.5;
    });
  });

  return (
    <group ref={groupRef}>
      {blocks.map((b, i) => (
        <mesh key={i} position={b.pos} scale={b.scale}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            color={b.color}
            emissive={b.color}
            emissiveIntensity={0.45}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

function PlatformDecorProp({ prop }) {
  const animRef = useRef();

  useFrame((state) => {
    if (!animRef.current) return;
    const t = state.clock.elapsedTime;
    if (prop.type === 'coin') {
      animRef.current.rotation.y = t * 2.4;
      animRef.current.position.y = 0.65 + Math.sin(t * 3 + prop.x) * 0.14;
    } else if (prop.type === 'totem') {
      animRef.current.rotation.y = -t * 1.4;
    }
  });

  if (prop.type === 'crystal') {
    return (
      <group position={[prop.x, -0.18, prop.z]}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.45, 0.55, 0.3, 6]} />
          <meshStandardMaterial color="#1e2759" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial color={prop.color} emissive={prop.color} emissiveIntensity={0.7} />
        </mesh>
      </group>
    );
  }

  if (prop.type === 'tree') {
    return (
      <group position={[prop.x, -0.18, prop.z]}>
        <mesh position={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[0.26, 0.7, 0.26]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.85, 0]} castShadow>
          <boxGeometry args={[0.85, 0.5, 0.85]} />
          <meshStandardMaterial color={prop.color} emissive={prop.color} emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[0.55, 0.42, 0.55]} />
          <meshStandardMaterial color={prop.color} emissive={prop.color} emissiveIntensity={0.3} />
        </mesh>
      </group>
    );
  }

  if (prop.type === 'coin') {
    return (
      <group position={[prop.x, -0.18, prop.z]}>
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <cylinderGeometry args={[0.35, 0.42, 0.16, 12]} />
          <meshStandardMaterial color="#1e295b" />
        </mesh>
        <mesh ref={animRef} position={[0, 0.65, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.09, 14]} />
          <meshStandardMaterial color="#ffd166" emissive="#ffb703" emissiveIntensity={0.55} metalness={0.7} />
        </mesh>
      </group>
    );
  }

  if (prop.type === 'totem') {
    return (
      <group position={[prop.x, -0.18, prop.z]}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <boxGeometry args={[0.42, 1.3, 0.42]} />
          <meshStandardMaterial color="#1e2759" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh ref={animRef} position={[0, 1.48, 0]}>
          <torusGeometry args={[0.34, 0.05, 8, 16]} />
          <meshStandardMaterial color={prop.color} emissive={prop.color} emissiveIntensity={0.85} />
        </mesh>
      </group>
    );
  }

  if (prop.type === 'rock') {
    return (
      <group position={[prop.x, -0.18, prop.z]}>
        <mesh position={[0, 0.26, 0]} rotation={[0.2, 0.5, 0.1]} castShadow>
          <dodecahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial color={prop.color} roughness={0.85} metalness={0.1} />
        </mesh>
        <mesh position={[0.32, 0.16, 0.2]} rotation={[0.4, 0.2, 0]} castShadow>
          <dodecahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial color="#334155" roughness={0.85} />
        </mesh>
      </group>
    );
  }

  // Retro Supply Crate
  return (
    <group position={[prop.x, -0.18, prop.z]}>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.62, 0.6, 0.62]} />
        <meshStandardMaterial color="#92400e" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.66, 0.16, 0.66]} />
        <meshStandardMaterial color={prop.color} emissive={prop.color} emissiveIntensity={0.35} />
      </mesh>
    </group>
  );
}

function ArenaProps({ mapMeta }) {
  const cornerPylons = [
    [-11.5, 9.6, mapMeta.accentColor],
    [11.5, 9.6, '#ff2e63'],
    [-11.5, -11.2, '#b8ff00'],
    [11.5, -11.2, '#ffb703'],
  ];

  return (
    <group>
      {/* Multi-tiered Floating Arcade Island */}
      <mesh position={[0, -0.65, -0.8]} receiveShadow>
        <boxGeometry args={[24.5, 0.9, 22.5]} />
        <meshStandardMaterial color={mapMeta.deckColor} roughness={0.7} metalness={0.25} />
      </mesh>
      <mesh position={[0, -1.25, -0.8]}>
        <boxGeometry args={[22.0, 0.5, 20.0]} />
        <meshStandardMaterial color="#0b0e24" roughness={0.8} metalness={0.3} />
      </mesh>
      <mesh position={[0, -0.2, -0.8]}>
        <boxGeometry args={[24.7, 0.08, 22.7]} />
        <meshStandardMaterial
          color={mapMeta.accentColor}
          emissive={mapMeta.accentColor}
          emissiveIntensity={0.38}
        />
      </mesh>

      {/* Map-Specific 2.5D Platform Scenery Elements */}
      {(mapMeta.props || []).map((prop, idx) => (
        <PlatformDecorProp key={`${mapMeta.id}-prop-${idx}`} prop={prop} />
      ))}

      {/* Corner Neon Energy Pylons */}
      {cornerPylons.map(([x, z, color], idx) => (
        <group key={idx} position={[x, 0, z]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <boxGeometry args={[0.9, 2.2, 0.9]} />
            <meshStandardMaterial color="#1e2759" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, 2.25, 0]}>
            <octahedronGeometry args={[0.45, 0]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function ArcadeScene({
  gameState,
  targetableIds = [],
  onSelectTarget = null,
  activeEffect = null,
  hitPlayerId = null,
  respawnedPlayerId = null,
  highQuality = true,
}) {
  const mapId = gameState?.mapId || DEFAULT_MAP_ID;
  const mapMeta = useMemo(() => getMapMeta(mapId), [mapId]);
  const currentPlayer = gameState?.players?.[gameState.currentTurnIndex] || null;
  const targetSet = useMemo(() => new Set(targetableIds), [targetableIds]);

  const tileSlots = useMemo(() => {
    const counts = new Map();
    const assigned = new Map();
    for (const p of gameState?.players || []) {
      const idx = counts.get(p.position) || 0;
      counts.set(p.position, idx + 1);
      assigned.set(p.id, idx);
    }
    return { counts, assigned };
  }, [gameState?.players]);

  return (
    <Canvas
      shadows={highQuality}
      dpr={highQuality ? [1, 2] : [1, 1.25]}
      camera={{ position: [8.5, 20.5, 22.0], fov: 42, near: 0.5, far: 130 }}
      className="h-full w-full"
    >
      <color attach="background" args={['#090b1a']} />
      <fog attach="fog" args={['#090b1a', 32, 72]} />

      <ambientLight intensity={0.68} />
      <hemisphereLight args={['#93c5fd', '#1e1b4b', 0.72]} />
      <directionalLight
        position={[14, 26, 16]}
        intensity={1.75}
        castShadow={highQuality}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
      />
      <pointLight position={[-12, 8, -10]} color="#aa00ff" intensity={1.8} distance={30} />

      <gridHelper args={[50, 36, mapMeta.gridColor, '#1e295b']} position={[0, -0.19, -0.8]} />
      <ArenaProps mapMeta={mapMeta} />
      <FloatingPixelBlocks />

      <Board3D
        mapId={mapId}
        chestSquare={gameState?.chestSquare}
        activePlayerSquare={currentPlayer?.position}
      />

      {gameState?.chestSquare && (
        <Chest3D
          mapId={mapId}
          chestSquare={gameState.chestSquare}
          isWon={Boolean(gameState.winnerId)}
        />
      )}

      {(gameState?.players || []).map((player) => (
        <Character3D
          key={player.id}
          player={player}
          mapId={mapId}
          lastMovement={gameState?.lastMovement}
          slotIndexOnTile={tileSlots.assigned.get(player.id) || 0}
          totalOnTile={tileSlots.counts.get(player.position) || 1}
          isCurrentTurn={currentPlayer?.id === player.id && !gameState.winnerId}
          isTargetable={targetSet.has(player.id)}
          onSelectTarget={onSelectTarget}
          justHit={hitPlayerId === player.id}
          justRespawned={respawnedPlayerId === player.id}
        />
      ))}

      <PowerUpEffects3D activeEffect={activeEffect} mapId={mapId} />

      <OrbitControls
        enablePan={false}
        minDistance={13}
        maxDistance={36}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.35}
        target={[0, 0.4, 0.8]}
      />
    </Canvas>
  );
}
