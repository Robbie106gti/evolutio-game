import type { Animal } from "./model.ts";
import type { InstancedMesh } from "three";

type Path = {
  x: number; y: number; z: number; angle: number;
  pivotX: number; pivotZ: number; cos: number; sin: number;
};
type Span = { start: number; end: number };
type PoseBuffer = {
  source: Float32Array;
  spans: Map<number, Span>;
  target: Float32Array;
  delta: Float32Array;
  groups: { start: number; end: number; path: Path }[];
};

// Coordinates here are presentation only. Feeding, collisions and saves use the worker state.
export class AnimalMotion {
  private paths = new Map<number, Path>();
  private start = 0;
  private duration = 0;
  private remaining = 0;
  private lastArrival = 0;
  private buffers = new Map<InstancedMesh, PoseBuffer>();

  reset() {
    this.paths.clear();
    this.buffers.clear();
    this.remaining = this.duration = this.lastArrival = 0;
  }

  begin(animals: Animal[], now: number, expectedMs: number) {
    const previous = this.paths;
    const paths = new Map<number, Path>();
    for (const a of animals) {
      const old = previous.get(a.id);
      // A new snapshot can arrive before the previous journey has finished.
      paths.set(a.id, {
        x: a.x + (old?.x ?? 0) * this.remaining,
        y: a.altitude + (old?.y ?? 0) * this.remaining,
        z: a.z + (old?.z ?? 0) * this.remaining,
        angle: (a.angle ?? 0) + (old?.angle ?? 0) * this.remaining,
        pivotX: a.x, pivotZ: a.z, cos: 1, sin: 0,
      });
    }
    this.paths = paths;
    this.duration = Math.max(32, Math.min(500, this.lastArrival ? now - this.lastArrival : expectedMs));
    this.start = this.lastArrival = now;
    this.remaining = 1;
  }

  finish(animals: Animal[]) {
    const next = new Map<number, Path>();
    for (const a of animals) {
      const path = this.paths.get(a.id);
      if (!path) continue;
      path.x -= a.x;
      path.y -= a.altitude;
      path.z -= a.z;
      const distanceSq = path.x ** 2 + path.y ** 2 + path.z ** 2;
      if (distanceSq > 144) continue;
      const turn = path.angle - (a.angle ?? 0);
      path.angle = Math.atan2(Math.sin(turn), Math.cos(turn));
      path.pivotX = a.x;
      path.pivotZ = a.z;
      next.set(a.id, path);
    }
    this.paths = next;
    if (!next.size) this.remaining = 0;
  }

  position = (a: Animal, now?: number) => {
    const path = this.paths.get(a.id);
    const remaining = now !== undefined && this.remaining
      ? Math.max(0, 1 - (now - this.start) / this.duration)
      : this.remaining;
    return path && remaining ? {
      x: a.x + remaining * path.x,
      altitude: a.altitude + remaining * path.y,
      z: a.z + remaining * path.z,
    } : a;
  };

  private buffer(mesh: InstancedMesh) {
    let buffer = this.buffers.get(mesh);
    if (!buffer) {
      buffer = { source: new Float32Array(), spans: new Map(), target: new Float32Array(),
        delta: new Float32Array(), groups: [] };
      this.buffers.set(mesh, buffer);
    }
    return buffer;
  }

  // Parts for one animal are emitted consecutively in each instanced mesh.
  capture(mesh: InstancedMesh, ids: number[]) {
    const b = this.buffer(mesh);
    const length = mesh.count * 16;
    if (b.source.length < length) b.source = new Float32Array(length);
    b.source.set(mesh.instanceMatrix.array.subarray(0, length));
    b.spans.clear();
    for (let start = 0; start < mesh.count;) {
      let end = start + 1;
      while (end < mesh.count && ids[end] === ids[start]) end++;
      b.spans.set(ids[start], { start, end });
      start = end;
    }
  }

  bind(mesh: InstancedMesh, ids: number[]) {
    const b = this.buffer(mesh);
    const length = mesh.count * 16;
    if (b.target.length < length) {
      b.target = new Float32Array(length);
      b.delta = new Float32Array(length);
    }
    b.groups.length = 0;
    if (!this.remaining) return;
    b.target.set(mesh.instanceMatrix.array.subarray(0, length));
    for (let start = 0; start < mesh.count;) {
      const id = ids[start];
      let end = start + 1;
      while (end < mesh.count && ids[end] === id) end++;
      const path = this.paths.get(id);
      if (path) {
        const span = b.spans.get(id);
        const matched = span && span.end - span.start === end - start;
        const c = Math.cos(path.angle), s = Math.sin(path.angle);
        let active = Math.abs(path.x) + Math.abs(path.y) + Math.abs(path.z) + Math.abs(path.angle) > 0.0001;
        // Align the displayed pose to the new heading before blending limb offsets.
        // This keeps the body rigid through a U-turn. New parts use the new pose.
        for (let i = start; i < end; i++) {
          for (let column = 0; column < 4; column++) {
            const k = i * 16 + column * 4;
            let dx = 0, dy = 0, dz = 0;
            if (matched) {
              const j = k + (span.start - start) * 16;
              const position = column === 3;
              const px = position ? path.pivotX : 0, pz = position ? path.pivotZ : 0;
              const x = b.source[j] - px - (position ? path.x : 0);
              const z = b.source[j + 2] - pz - (position ? path.z : 0);
              dx = px + c * x + s * z - b.target[k];
              dy = b.source[j + 1] - (position ? path.y : 0) - b.target[k + 1];
              dz = pz - s * x + c * z - b.target[k + 2];
              if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.0001) active = true;
            }
            b.delta[k] = dx;
            b.delta[k + 1] = dy;
            b.delta[k + 2] = dz;
          }
        }
        if (active) b.groups.push({ start, end, path });
      }
      start = end;
    }
  }

  draw(now: number) {
    if (!this.remaining) return false;
    const t = this.remaining = Math.max(0, 1 - (now - this.start) / this.duration);
    for (const path of this.paths.values()) {
      path.cos = Math.cos(path.angle * t);
      path.sin = Math.sin(path.angle * t);
    }
    let changed = false;
    for (const [mesh, b] of this.buffers) {
      if (!b.groups.length) continue;
      const out = mesh.instanceMatrix.array;
      for (const { start, end, path } of b.groups) {
        const c = path.cos, s = path.sin;
        const tx = path.x * t + (1 - c) * path.pivotX + s * path.pivotZ;
        const tz = path.z * t + (1 - c) * path.pivotZ - s * path.pivotX;
        for (let k = start * 16; k < end * 16; k += 4) {
          const x = b.target[k] + b.delta[k] * t;
          const z = b.target[k + 2] + b.delta[k + 2] * t;
          const position = k % 16 === 12;
          out[k] = c * x - s * z + (position ? tx : 0);
          out[k + 1] = b.target[k + 1] + b.delta[k + 1] * t + (position ? path.y * t : 0);
          out[k + 2] = s * x + c * z + (position ? tz : 0);
        }
      }
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
      changed = true;
    }
    return changed;
  }
}
