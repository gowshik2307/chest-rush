import React, { useMemo } from 'react';
import * as THREE from 'three';
import { DEFAULT_MAP_ID, getBoardSquares } from '@shared/constants/board.js';

const TILE_PALETTE = {
  START: { top: '#0ea5e9', side: '#0369a1', border: '#7dd3fc', badge: 'START', trim: '#38bdf8' },
  FINISH: { top: '#f59e0b', side: '#b45309', border: '#fde68a', badge: '50', trim: '#fbbf24' },
  CANNON: { top: '#e11d48', side: '#881337', border: '#fda4af', badge: 'CANNON', trim: '#fb7185' },
  MEDICINE: { top: '#10b981', side: '#065f46', border: '#6ee7b7', badge: 'MED +3', trim: '#34d399' },
  GUN: { top: '#06b6d4', side: '#155e75', border: '#67e8f9', badge: 'BLASTER', trim: '#22d3ee' },
  TAR_BARREL: { top: '#9333ea', side: '#581c87', border: '#d8b4fe', badge: 'BARREL', trim: '#c084fc' },
  NORMAL_A: { top: '#23316b', side: '#141c45', border: '#5e74d4', badge: '', trim: '#3b4e9e' },
  NORMAL_B: { top: '#2b3b80', side: '#192252', border: '#7289eb', badge: '', trim: '#4b61bd' },
};

function createTileTexture(square) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  let paletteKey = square.number % 2 === 0 ? 'NORMAL_A' : 'NORMAL_B';
  if (square.isStart) paletteKey = 'START';
  else if (square.isFinish) paletteKey = 'FINISH';
  else if (square.powerUpType) paletteKey = square.powerUpType;

  const pal = TILE_PALETTE[paletteKey];

  ctx.fillStyle = pal.top;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  for (let x = 0; x < 256; x += 32) {
    for (let y = 0; y < 256; y += 32) {
      if ((x / 32 + y / 32) % 2 === 0) {
        ctx.fillRect(x, y, 32, 32);
      }
    }
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(28, 52);
  ctx.lineTo(58, 52);
  ctx.lineTo(74, 36);
  ctx.moveTo(228, 204);
  ctx.lineTo(198, 204);
  ctx.lineTo(182, 220);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  for (const [rx, ry] of [
    [28, 28],
    [228, 28],
    [28, 228],
    [228, 228],
  ]) {
    ctx.fillRect(rx - 4, ry - 4, 8, 8);
  }

  if (!square.powerUpType && !square.isStart && !square.isFinish) {
    ctx.fillStyle = square.number % 3 === 0 ? 'rgba(0, 229, 255, 0.32)' : 'rgba(255, 183, 3, 0.28)';
    ctx.beginPath();
    ctx.moveTo(128, 30);
    ctx.lineTo(140, 44);
    ctx.lineTo(128, 58);
    ctx.lineTo(116, 44);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(78, 198, 100, 10);
    ctx.fillStyle = 'rgba(0, 229, 255, 0.45)';
    ctx.fillRect(94, 198, 68, 10);
  }

  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  ctx.strokeStyle = 'rgba(9,11,26,0.45)';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, 220, 220);

  if (square.powerUpType && !square.isFinish) {
    drawPowerIcon(ctx, square.powerUpType);
  } else if (square.isFinish) {
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(76, 172);
    ctx.lineTo(86, 118);
    ctx.lineTo(114, 145);
    ctx.lineTo(128, 106);
    ctx.lineTo(142, 145);
    ctx.lineTo(170, 118);
    ctx.lineTo(180, 172);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font =
    square.powerUpType || square.isStart || square.isFinish
      ? 'bold 64px "Orbitron", "Arial Black", sans-serif'
      : 'bold 84px "Orbitron", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 8;
  const numY = square.powerUpType || square.isStart || square.isFinish ? 78 : 128;
  ctx.fillText(String(square.number), 128, numY);

  if (pal.badge) {
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(9, 11, 26, 0.8)';
    ctx.fillRect(30, 188, 196, 38);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Orbitron", sans-serif';
    ctx.fillText(pal.badge, 128, 208);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function drawPowerIcon(ctx, type) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.strokeStyle = 'rgba(9,11,26,0.75)';
  ctx.lineWidth = 4;

  if (type === 'CANNON') {
    ctx.beginPath();
    ctx.arc(128, 146, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(146, 112, 14, 14);
  } else if (type === 'MEDICINE') {
    ctx.fillRect(114, 116, 28, 60);
    ctx.fillRect(98, 132, 60, 28);
  } else if (type === 'GUN') {
    ctx.fillRect(88, 132, 72, 20);
    ctx.fillRect(102, 150, 20, 26);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(164, 136, 16, 10);
  } else if (type === 'TAR_BARREL') {
    ctx.fillRect(100, 118, 56, 56);
    ctx.strokeRect(100, 118, 56, 56);
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(100, 132, 56, 8);
    ctx.fillRect(100, 154, 56, 8);
  }
  ctx.restore();
}

export function getTileTopY(square) {
  const capThickness = square.isFinish ? 0.44 : square.isPowerSquare ? 0.36 : 0.28;
  return square.y + capThickness / 2;
}

function TileArch({ square, color }) {
  const topY = getTileTopY(square);
  return (
    <group position={[square.x, topY, square.z]} rotation={[0, square.dirAngle || 0, 0]}>
      <mesh position={[-0.68, 0.62, 0]} castShadow>
        <boxGeometry args={[0.14, 1.24, 0.14]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.68, 0.62, 0]} castShadow>
        <boxGeometry args={[0.14, 1.24, 0.14]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0, 1.26, 0]} castShadow>
        <boxGeometry args={[1.52, 0.16, 0.18]} />
        <meshStandardMaterial color="#ffd166" emissive={color} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function BoardTile({ square, isChestSquare, isCurrentPlayerSquare }) {
  const texture = useMemo(() => createTileTexture(square), [square]);

  const pal = useMemo(() => {
    if (square.isStart) return TILE_PALETTE.START;
    if (square.isFinish) return TILE_PALETTE.FINISH;
    if (square.powerUpType) return TILE_PALETTE[square.powerUpType];
    return square.number % 2 === 0 ? TILE_PALETTE.NORMAL_A : TILE_PALETTE.NORMAL_B;
  }, [square]);

  const capThickness = square.isFinish ? 0.44 : square.isPowerSquare ? 0.36 : 0.28;
  const floorBaseY = -0.2;
  const capBottomY = square.y - capThickness / 2;
  const pillarHeight = Math.max(0.26, capBottomY - floorBaseY);
  const pillarCenterY = floorBaseY + pillarHeight / 2;
  const topY = square.y + capThickness / 2;

  const materials = useMemo(() => {
    const sideMat = new THREE.MeshStandardMaterial({
      color: pal.side,
      roughness: 0.48,
      metalness: 0.25,
    });
    const topMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.35,
      metalness: 0.15,
      emissive: isChestSquare ? new THREE.Color('#f59e0b') : new THREE.Color('#000000'),
      emissiveIntensity: isChestSquare ? 0.32 : 0,
    });
    return [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
  }, [pal.side, texture, isChestSquare]);

  return (
    <group position={[square.x, 0, square.z]}>
      {/* Stepped Base Plinth on Arena Floor */}
      <mesh position={[0, floorBaseY + 0.08, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.44, 0.16, 1.44]} />
        <meshStandardMaterial color="#1d275e" roughness={0.6} metalness={0.35} />
      </mesh>

      {/* Main Sculpted Support Column */}
      <mesh position={[0, pillarCenterY, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.18, pillarHeight, 1.18]} />
        <meshStandardMaterial color="#151b42" roughness={0.65} metalness={0.3} />
      </mesh>

      {/* Glowing Neon Under-Cap Collar */}
      <mesh position={[0, capBottomY - 0.04, 0]} castShadow>
        <boxGeometry args={[1.42, 0.08, 1.42]} />
        <meshStandardMaterial
          color={pal.trim}
          emissive={pal.trim}
          emissiveIntensity={square.isPowerSquare || square.isFinish ? 0.55 : 0.18}
        />
      </mesh>

      {/* Chunky Overhanging Tile Cap */}
      <mesh position={[0, square.y, 0]} castShadow receiveShadow material={materials}>
        <boxGeometry args={[1.56, capThickness, 1.56]} />
      </mesh>

      {/* Corner Beacons on Power Squares & Finish Citadel */}
      {(square.isPowerSquare || square.isFinish) &&
        [
          [-0.68, -0.68],
          [0.68, -0.68],
          [-0.68, 0.68],
          [0.68, 0.68],
        ].map(([cx, cz], idx) => (
          <mesh key={idx} position={[cx, topY + (square.isFinish ? 0.16 : 0.07), cz]} castShadow>
            <boxGeometry args={[0.13, square.isFinish ? 0.32 : 0.14, 0.13]} />
            <meshStandardMaterial
              color={square.isFinish ? '#ffd166' : pal.trim}
              emissive={square.isFinish ? '#ffb703' : pal.trim}
              emissiveIntensity={0.75}
            />
          </mesh>
        ))}

      {/* Highlight ring for current player's square or chest square */}
      {(isChestSquare || isCurrentPlayerSquare) && (
        <mesh position={[0, topY + 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.72, 0.88, 4]} />
          <meshBasicMaterial
            color={isChestSquare ? '#ffd166' : '#00e5ff'}
            transparent
            opacity={0.95}
          />
        </mesh>
      )}
    </group>
  );
}

function PathConnector({ from, to }) {
  const start = new THREE.Vector3(from.x, from.y - 0.08, from.z);
  const end = new THREE.Vector3(to.x, to.y - 0.08, to.z);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const dir = end.clone().sub(start);
  const length = dir.length();

  const quat = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
    return q;
  }, [dir]);

  return (
    <group position={mid} quaternion={quat}>
      {/* Recessed Bridge Deck */}
      <mesh receiveShadow castShadow>
        <boxGeometry args={[0.58, 0.16, length]} />
        <meshStandardMaterial color="#273578" roughness={0.55} metalness={0.35} />
      </mesh>
      {/* Left & Right Glowing Guardrails */}
      <mesh position={[-0.27, 0.11, 0]} castShadow>
        <boxGeometry args={[0.07, 0.1, length * 0.92]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.27, 0.11, 0]} castShadow>
        <boxGeometry args={[0.07, 0.1, length * 0.92]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.45} />
      </mesh>
      {/* Center Glowing Energy Rung */}
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[0.42, 0.04, 0.18]} />
        <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

export function Board3D({ mapId = DEFAULT_MAP_ID, chestSquare, activePlayerSquare }) {
  const squares = useMemo(() => getBoardSquares(mapId), [mapId]);
  const startSq = squares[0];
  const finishSq = squares[squares.length - 1];

  return (
    <group>
      {squares.slice(0, -1).map((sq, idx) => (
        <PathConnector key={`conn-${mapId}-${sq.number}`} from={sq} to={squares[idx + 1]} />
      ))}

      {squares.map((sq) => (
        <BoardTile
          key={`${mapId}-${sq.number}`}
          square={sq}
          isChestSquare={sq.number === chestSquare}
          isCurrentPlayerSquare={sq.number === activePlayerSquare}
        />
      ))}

      {startSq && <TileArch square={startSq} color="#00e5ff" />}
      {finishSq && <TileArch square={finishSq} color="#ffb703" />}
    </group>
  );
}
