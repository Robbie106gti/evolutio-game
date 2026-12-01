export interface TrailPoint { x: number; z: number }
export interface AntTrail { source: number; expires: number; points: TrailPoint[] }

// Every direction advances toward the hill. Compare cover along the next short
// stretch of the real route; a distant tree across the river offers no shelter.
const homewardDirections = [0, -0.55, 0.55, -0.95, 0.95].map(angle => ({
  forward: Math.cos(angle), side: Math.sin(angle),
}));

export function coveredReturnWaypoint(
  from: TrailPoint, hill: TrailPoint,
  coverAt: (point: TrailPoint) => number,
  depthAt: (x: number, z: number) => number,
  danger?: TrailPoint,
): TrailPoint {
  const dx = hill.x - from.x, dz = hill.z - from.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 1.4) return hill;
  const step = Math.min(2.4, distance * 0.65) / distance;
  let best = hill, bestScore = -Infinity;
  for (const { forward, side } of homewardDirections) {
    const x = (dx * forward - dz * side) * step;
    const z = (dz * forward + dx * side) * step;
    const middle = { x: from.x + x / 2, z: from.z + z / 2 };
    const end = { x: from.x + x, z: from.z + z };
    if (depthAt(middle.x, middle.z) >= 0.1 || depthAt(end.x, end.z) >= 0.1 ||
        nearAntDanger(middle, danger) || nearAntDanger(end, danger)) continue;
    const score = (coverAt(middle) + coverAt(end)) / 2 + 0.35 * forward;
    if (score > bestScore) {
      bestScore = score;
      best = side === 0 ? hill : end;
    }
  }
  return best;
}

export function nearAntDanger(point: TrailPoint, danger: TrailPoint | undefined) {
  return !!danger && (point.x - danger.x) ** 2 + (point.z - danger.z) ** 2 < 4;
}

// Record a successful return trip from the food back to the hill. Workers
// walk the samples in reverse, picking up the trail near their current spot.
export function markTrail(points: TrailPoint[], pos: TrailPoint) {
  const last = points.at(-1);
  if (!last || Math.hypot(last.x - pos.x, last.z - pos.z) >= 0.8) {
    if (points.length >= 64) points.splice(1, 1);
    points.push({ x: pos.x, z: pos.z });
  }
}

export function nextTrailPoint(trail: AntTrail, pos: TrailPoint) {
  let index = 0, nearest = Infinity;
  for (let i = 0; i < trail.points.length; i++) {
    const p = trail.points[i], distance = Math.hypot(pos.x - p.x, pos.z - p.z);
    if (distance < nearest) { nearest = distance; index = i; }
  }
  return trail.points[Math.max(0, index - 1)];
}
