export const START = { x: 50, y: 50 };
export const RADIUS = 1.4;
export const TICK_MS = 50;
export const MAX_STEPS = 600;
export const EXITS = [
  { side: 'left', top: 5, bottom: 29 },
  { side: 'left', top: 38, bottom: 62 },
  { side: 'left', top: 71, bottom: 95 },
  { side: 'right', top: 5, bottom: 29 },
  { side: 'right', top: 38, bottom: 62 },
  { side: 'right', top: 71, bottom: 95 },
];

// Positions use the same 100 × 100 coordinate system as the visible board.
export const FIXED_WALLS = [
  { x: 30, y: 10, w: 1.6, h: 10 },
  { x: 66, y: 10, w: 1.6, h: 10 },
  { x: 41, y: 24, w: 11, h: 1.6 },
  { x: 60, y: 27, w: 10, h: 1.6 },
  { x: 25, y: 39, w: 11, h: 1.6 },
  { x: 43, y: 36, w: 1.6, h: 11 },
  { x: 63, y: 42, w: 1.6, h: 11 },
  { x: 31, y: 62, w: 1.6, h: 10 },
  { x: 43, y: 65, w: 10, h: 1.6 },
  { x: 66, y: 64, w: 10, h: 1.6 },
  { x: 39, y: 83, w: 11, h: 1.6 },
  { x: 61, y: 81, w: 1.6, h: 10 },
];

export const SLOTS = [
  { x: 42, y: 12, w: 10, h: 1.6 },
  { x: 22, y: 25, w: 10, h: 1.6 },
  { x: 74, y: 20, w: 1.6, h: 11 },
  { x: 54, y: 32, w: 1.6, h: 10 },
  { x: 69, y: 38, w: 10, h: 1.6 },
  { x: 35, y: 47, w: 1.6, h: 10 },
  { x: 22, y: 55, w: 10, h: 1.6 },
  { x: 51, y: 57, w: 10, h: 1.6 },
  { x: 73, y: 51, w: 1.6, h: 10 },
  { x: 22, y: 77, w: 10, h: 1.6 },
  { x: 54, y: 73, w: 1.6, h: 10 },
  { x: 69, y: 86, w: 10, h: 1.6 },
].map((wall, index) => ({ ...wall, key: `wall-${index + 1}` }));

export function obstacles(walls) {
  return [...FIXED_WALLS, ...SLOTS.filter(slot => walls.includes(slot.key))];
}

export function overlaps(x, y, wall) {
  const closestX = Math.max(wall.x, Math.min(x, wall.x + wall.w));
  const closestY = Math.max(wall.y, Math.min(y, wall.y + wall.h));
  return Math.hypot(x - closestX, y - closestY) <= RADIUS;
}

export function exitAt(x, y) {
  return EXITS.findIndex(exit => (
    (exit.side === 'left' ? x <= 18 : x >= 82)
    && y >= exit.top + RADIUS
    && y <= exit.bottom - RADIUS
  ));
}

function clearPosition(x, y, walls) {
  if (y < 3 + RADIUS || y > 97 - RADIUS) return false;
  if ((x < 18 + RADIUS || x > 82 - RADIUS) && exitAt(x <= 50 ? 18 : 82, y) < 0) return false;
  return !walls.some(wall => overlaps(x, y, wall));
}

// A conservative flood fill uses the same obstacle geometry and body radius as movement.
export function canEscape(walls) {
  const barriers = obstacles(walls);
  const queue = [START];
  const visited = new Set([`${START.x},${START.y}`]);
  for (let index = 0; index < queue.length; index++) {
    const point = queue[index];
    if (exitAt(point.x, point.y) >= 0) return true;
    for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
      const x = point.x + dx;
      const y = point.y + dy;
      const key = `${x},${y}`;
      if (visited.has(key) || !clearPosition(x, y, barriers) || !clearPosition(point.x + dx / 2, point.y + dy / 2, barriers)) continue;
      visited.add(key);
      queue.push({ x, y });
    }
  }
  return false;
}

export function moveBug(round, random) {
  const barriers = obstacles(round.walls);
  let angle = round.angle;
  if (random() < 0.09) angle += (random() - 0.5) * 1.8;
  const dx = Math.cos(angle) * 0.85;
  const dy = Math.sin(angle) * 0.85;
  const x = round.position.x + dx;
  const y = round.position.y + dy;
  if (clearPosition(x, y, barriers)) {
    round.position = { x, y };
  } else {
    // Reflect at the obstructed axis, then add a small random turn to avoid loops.
    const blockedX = !clearPosition(x, round.position.y, barriers);
    angle = blockedX ? Math.PI - angle : -angle;
    angle += (random() - 0.5) * 0.5;
  }
  round.angle = angle;
  round.steps++;
  if (round.steps % 3 === 0) round.path.push({ ...round.position });
  return exitAt(round.position.x, round.position.y);
}
