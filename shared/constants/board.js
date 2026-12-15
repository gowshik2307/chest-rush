import { FINAL_SQUARE, POWER_UPS, POWER_UP_CYCLE, START_SQUARE } from './gameConfig.js';

export const TOTAL_SQUARES = FINAL_SQUARE;
export const DEFAULT_MAP_ID = 'serpentine';

function decorateSquares(rawCoords, finishElevation = 2.85) {
  let powerIndex = 0;
  return rawCoords.map((coord, idx) => {
    const number = idx + 1;
    const isStart = number === START_SQUARE;
    const isFinish = number === FINAL_SQUARE;
    const isPowerSquare = number % 5 === 0;

    let powerUpType = null;
    if (isPowerSquare) {
      powerUpType = POWER_UP_CYCLE[powerIndex % POWER_UP_CYCLE.length];
      powerIndex += 1;
    }

    const progress = (number - 1) / (FINAL_SQUARE - 1);
    const terraceTier = Math.floor((number - 1) / 5) * 0.24;
    const baseElevation = isFinish
      ? finishElevation
      : 0.25 + progress * 1.15 + terraceTier + (isPowerSquare ? 0.14 : Math.sin(number * 0.55) * 0.06);

    const nextCoord = rawCoords[idx + 1];
    const dirAngle = nextCoord
      ? Math.atan2(nextCoord.x - coord.x, nextCoord.z - coord.z)
      : 0;

    return {
      number,
      x: Number(coord.x.toFixed(2)),
      y: Number(baseElevation.toFixed(3)),
      z: Number(coord.z.toFixed(2)),
      dirAngle: Number(dirAngle.toFixed(3)),
      type: isStart ? 'START' : isFinish ? 'FINISH' : isPowerSquare ? 'POWER' : 'NORMAL',
      isStart,
      isFinish,
      isPowerSquare,
      powerUpType,
      powerUp: powerUpType ? POWER_UPS[powerUpType] : null,
    };
  });
}

function buildSerpentineCoords() {
  const raw = [];
  for (let i = 0; i < 10; i++) raw.push({ x: -9 + i * 2.0, z: 7.2 + Math.sin(i * 0.6) * 0.15 });
  raw.push({ x: 9.2, z: 5.2 }, { x: 9.0, z: 3.2 });
  for (let i = 0; i < 9; i++) raw.push({ x: 7.0 - i * 2.0, z: 3.2 - Math.sin(i * 0.6) * 0.15 });
  raw.push({ x: -9.2, z: 1.2 }, { x: -9.0, z: -0.8 });
  for (let i = 0; i < 9; i++) raw.push({ x: -7.0 + i * 2.0, z: -0.8 + Math.sin(i * 0.6) * 0.15 });
  raw.push({ x: 9.2, z: -2.8 }, { x: 9.0, z: -4.8 });
  for (let i = 0; i < 9; i++) raw.push({ x: 7.0 - i * 2.0, z: -4.8 - Math.sin(i * 0.6) * 0.15 });
  raw.push({ x: -9.2, z: -6.8 }, { x: -9.0, z: -8.8 });
  for (let i = 0; i < 5; i++) {
    raw.push({ x: -6.8 + i * 2.2, z: -8.8 + (i === 4 ? -0.35 : Math.sin(i * 0.7) * 0.15) });
  }
  return raw;
}

function buildSpiralCoords() {
  const raw = [];
  // 1..10: bottom edge L->R
  for (let i = 0; i < 10; i++) raw.push({ x: -9 + i * 2.0, z: 7.4 });
  // 11..18: right edge B->T
  for (let i = 0; i < 8; i++) raw.push({ x: 9.0, z: 5.4 - i * 2.0 });
  // 19..27: top edge R->L
  for (let i = 0; i < 9; i++) raw.push({ x: 7.0 - i * 2.0, z: -8.6 });
  // 28..33: left edge T->B
  for (let i = 0; i < 6; i++) raw.push({ x: -9.0, z: -6.6 + i * 2.0 });
  // 34..40: inner bottom L->R
  for (let i = 0; i < 7; i++) raw.push({ x: -7.0 + i * 2.0, z: 3.4 });
  // 41..44: inner right B->T
  for (let i = 0; i < 4; i++) raw.push({ x: 5.0, z: 1.4 - i * 2.0 });
  // 45..48: inner top R->L
  for (let i = 0; i < 4; i++) raw.push({ x: 3.0 - i * 2.0, z: -4.6 });
  // 49..50: center vortex citadel
  raw.push({ x: -3.0, z: -2.2 });
  raw.push({ x: 0.0, z: -0.8 });
  return raw;
}

function buildTwinPeaksCoords() {
  const raw = [];
  // 1..5: front center to left wing
  for (let i = 0; i < 5; i++) raw.push({ x: -1.0 - i * 2.0, z: 7.4 });
  // 6..12: left edge up
  for (let i = 0; i < 7; i++) raw.push({ x: -9.0, z: 5.4 - i * 2.0 });
  // 13..15: top-left ridge
  for (let i = 0; i < 3; i++) raw.push({ x: -7.0 + i * 2.0, z: -6.6 });
  // 16..19: inner-left descent
  for (let i = 0; i < 4; i++) raw.push({ x: -3.0, z: -4.6 + i * 2.0 });
  // 20..22: center bridge
  for (let i = 0; i < 3; i++) raw.push({ x: -1.0 + i * 2.0, z: 1.4 });
  // 23..25: center-right drop
  for (let i = 0; i < 3; i++) raw.push({ x: 3.0, z: 3.4 + i * 2.0 });
  // 26..28: front-right wing
  for (let i = 0; i < 3; i++) raw.push({ x: 5.0 + i * 2.0, z: 7.4 });
  // 29..36: right edge climb
  for (let i = 0; i < 8; i++) raw.push({ x: 9.0, z: 5.4 - i * 2.0 });
  // 37..41: top-right ridge
  for (let i = 0; i < 5; i++) raw.push({ x: 7.0 - i * 2.0, z: -8.6 });
  // 42..44: center spire entry
  for (let i = 0; i < 3; i++) raw.push({ x: -1.0, z: -6.6 + i * 2.0 });
  // 45..46: eastern ledge
  raw.push({ x: 1.0, z: -2.6 }, { x: 3.0, z: -2.6 });
  // 47..50: eastern peak loop to summit
  raw.push({ x: 5.0, z: -2.6 }, { x: 5.0, z: -4.6 }, { x: 5.0, z: -6.6 }, { x: 2.8, z: -5.2 });
  return raw;
}

export const BOARD_MAPS = [
  {
    id: 'serpentine',
    name: 'Neon Switchback',
    subtitle: 'Classic winding S-curve climb',
    accentColor: '#00e5ff',
    gridColor: '#00e5ff',
    deckColor: '#101536',
    squares: decorateSquares(buildSerpentineCoords(), 2.85),
    props: [
      { type: 'crystal', x: -5.5, z: 5.2, color: '#00e5ff' },
      { type: 'crate', x: 3.5, z: 5.2, color: '#ffb703' },
      { type: 'tree', x: -3.0, z: 1.2, color: '#10b981' },
      { type: 'crystal', x: 5.5, z: -2.8, color: '#aa00ff' },
      { type: 'crate', x: -4.5, z: -6.8, color: '#ff2e63' },
      { type: 'tree', x: 6.2, z: -8.4, color: '#00e5ff' },
      { type: 'totem', x: -1.5, z: 5.2, color: '#ff2e63' },
      { type: 'coin', x: 6.0, z: 5.2, color: '#ffd166' },
      { type: 'rock', x: 1.5, z: 1.2, color: '#475569' },
      { type: 'coin', x: -6.2, z: -2.8, color: '#ffd166' },
      { type: 'totem', x: 0.0, z: -2.8, color: '#00e5ff' },
      { type: 'rock', x: 4.5, z: -6.8, color: '#64748b' },
    ],
  },
  {
    id: 'spiral',
    name: 'Cyber Vortex',
    subtitle: 'Clockwise spiral into the center citadel',
    accentColor: '#aa00ff',
    gridColor: '#aa00ff',
    deckColor: '#151038',
    squares: decorateSquares(buildSpiralCoords(), 3.15),
    props: [
      { type: 'crystal', x: -6.5, z: 5.4, color: '#aa00ff' },
      { type: 'tree', x: 7.0, z: 5.4, color: '#00e5ff' },
      { type: 'crate', x: 7.0, z: -6.6, color: '#ffb703' },
      { type: 'crystal', x: -6.8, z: -6.4, color: '#ff2e63' },
      { type: 'crate', x: 2.6, z: -1.4, color: '#ffd166' },
      { type: 'tree', x: -5.0, z: 0.4, color: '#10b981' },
      { type: 'totem', x: 0.0, z: 5.4, color: '#00e5ff' },
      { type: 'coin', x: 2.5, z: 5.4, color: '#ffd166' },
      { type: 'rock', x: 7.0, z: -0.6, color: '#475569' },
      { type: 'totem', x: 0.0, z: -6.6, color: '#ff2e63' },
      { type: 'coin', x: -1.4, z: 1.2, color: '#ffd166' },
      { type: 'rock', x: 2.8, z: 1.2, color: '#64748b' },
    ],
  },
  {
    id: 'twin-peaks',
    name: 'Twin Circuit',
    subtitle: 'Double-wing canyon & bridge sprint',
    accentColor: '#ff2e63',
    gridColor: '#ff2e63',
    deckColor: '#161130',
    squares: decorateSquares(buildTwinPeaksCoords(), 3.0),
    props: [
      { type: 'crystal', x: -6.0, z: 3.4, color: '#ff2e63' },
      { type: 'tree', x: -6.0, z: -2.6, color: '#00e5ff' },
      { type: 'crate', x: 0.0, z: 5.0, color: '#ffb703' },
      { type: 'crystal', x: 6.2, z: 3.5, color: '#b8ff00' },
      { type: 'tree', x: 6.8, z: 0.2, color: '#aa00ff' },
      { type: 'crate', x: -5.2, z: -8.8, color: '#00e5ff' },
      { type: 'totem', x: -6.0, z: 0.4, color: '#ffb703' },
      { type: 'coin', x: 0.0, z: 3.4, color: '#ffd166' },
      { type: 'rock', x: -6.0, z: 5.4, color: '#475569' },
      { type: 'totem', x: 7.0, z: -3.5, color: '#00e5ff' },
      { type: 'coin', x: 1.5, z: -5.8, color: '#ffd166' },
      { type: 'rock', x: 7.0, z: 5.4, color: '#64748b' },
    ],
  },
];

const MAPS_BY_ID = new Map(BOARD_MAPS.map((m) => [m.id, m]));

export function getMapMeta(mapId = DEFAULT_MAP_ID) {
  return MAPS_BY_ID.get(mapId) || BOARD_MAPS[0];
}

export function getBoardSquares(mapId = DEFAULT_MAP_ID) {
  return getMapMeta(mapId).squares;
}

export const BOARD_SQUARES = BOARD_MAPS[0].squares;

export function getSquareByNumber(squareNumber, mapId = DEFAULT_MAP_ID) {
  const squares = getBoardSquares(mapId);
  if (!Number.isInteger(squareNumber) || squareNumber < 1 || squareNumber > TOTAL_SQUARES) {
    return null;
  }
  return squares[squareNumber - 1];
}

export function getPowerUpForSquare(squareNumber, mapId = DEFAULT_MAP_ID) {
  const sq = getSquareByNumber(squareNumber, mapId);
  return sq ? sq.powerUp : null;
}
