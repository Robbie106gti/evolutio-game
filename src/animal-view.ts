import {
  Frustum,
  Matrix4,
  Quaternion,
  Sphere,
  Vector3,
  type PerspectiveCamera,
} from "three";
import { SPECIES } from "./species.ts";
import { growthScale } from "./biology.ts";
import type { Animal } from "./model.ts";

export const CLOSE_ANIMALS = 24;
export type AnimalDetail = "outline" | "standard" | "close";

// Reuse this padded view between worker snapshots. The extra margin covers
// short camera moves, terrain relief, shadows and interpolated movement.
export class AnimalView {
  private frustum = new Frustum();
  private projection = new Matrix4();
  private bounds = new Sphere();
  private eye = new Vector3();
  private orientation = new Quaternion();
  private focus = new Vector3();
  private aspect = 0;
  private zoom = 0;
  private focalPixels = 0;
  private close = new Set<number>();
  private candidates: { id: number; score: number }[] = [];

  get overview() {
    return this.zoom < 9;
  }

  needsUpdate(
    camera: PerspectiveCamera,
    target: Vector3,
    pixelsPerUnit: number,
  ) {
    if (this.zoom > 0 && this.zoom < 9 && pixelsPerUnit < 9) return false;
    return (
      this.aspect !== camera.aspect ||
      this.focus.distanceToSquared(target) > 9 ||
      this.eye.distanceToSquared(camera.position) > 16 ||
      Math.abs(this.orientation.dot(camera.quaternion)) < 0.9998 ||
      Math.abs(pixelsPerUnit - this.zoom) > this.zoom * 0.16 ||
      pixelsPerUnit < 9 !== this.overview
    );
  }

  update(
    camera: PerspectiveCamera,
    target: Vector3,
    pixelsPerUnit: number,
    animals: Animal[],
    selected: number,
  ) {
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(
      this.projection.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    this.eye.copy(camera.position);
    this.orientation.copy(camera.quaternion);
    this.focus.copy(target);
    this.aspect = camera.aspect;
    this.zoom = pixelsPerUnit;
    this.focalPixels = pixelsPerUnit * this.eye.distanceTo(target);
    this.close.clear();
    this.candidates.length = 0;
    if (pixelsPerUnit < 9) return;
    for (const a of animals) {
      if (SPECIES[a.species].family !== "mammal" && a.species !== "turtle")
        continue;
      if (!this.visible(a)) continue;
      const pixels = this.size(a);
      if (pixels < 30 && (a.id !== selected || pixels < 10)) continue;
      const distance = (a.x - target.x) ** 2 + (a.z - target.z) ** 2;
      this.candidates.push({
        id: a.id,
        score: a.id === selected ? Infinity : pixels / (1 + distance * 0.04),
      });
    }
    this.candidates.sort((a, b) => b.score - a.score);
    for (let i = 0; i < Math.min(CLOSE_ANIMALS, this.candidates.length); i++)
      this.close.add(this.candidates[i].id);
  }

  visible(a: Animal) {
    if (this.overview) return true;
    this.bounds.center.set(a.x, 2 + a.altitude, a.z);
    this.bounds.radius = 9 + 2 * SPECIES[a.species].size * a.genes.size;
    return this.frustum.intersectsSphere(this.bounds);
  }

  private size(a: Animal) {
    const distance = Math.hypot(
      a.x - this.eye.x,
      2 + a.altitude - this.eye.y,
      a.z - this.eye.z,
    );
    return (
      (this.focalPixels *
        SPECIES[a.species].size *
        a.genes.size *
        growthScale(a)) /
      Math.max(1, distance)
    );
  }

  detail(a: Animal): AnimalDetail {
    if (this.zoom < 9) return "outline";
    return this.close.has(a.id)
      ? "close"
      : this.size(a) < 8
        ? "outline"
        : "standard";
  }
}
