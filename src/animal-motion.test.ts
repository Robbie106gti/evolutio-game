import { AnimalMotion } from "./animal-motion.ts";
import type { Animal } from "./model.ts";
import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial } from "three";

const motion = new AnimalMotion();
const animal = { id: 7, x: 0, altitude: 0, z: 0 } as Animal;
const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 1);
function update(x: number, now: number) {
  motion.begin([animal], now, 300);
  animal.x = x;
  motion.finish([animal]);
  mesh.setMatrixAt(0, new Matrix4().makeTranslation(x + 0.5, 0, 0));
  motion.bind(mesh, [animal.id]);
}
function check(now: number, x: number) {
  motion.draw(now);
  if (Math.abs(mesh.instanceMatrix.array[12] - x - 0.5) > 0.001 ||
      Math.abs(motion.position(animal).x - x) > 0.001)
    throw new Error("Body part and follow target must share the displayed position");
}
update(3, 100);
check(100, 0);
check(250, 1.5);
update(6, 250);
check(250, 1.5);
check(400, 6);
update(50, 450);
check(450, 50);
motion.reset();
if (motion.draw(500)) throw new Error("Reset retained motion");
console.log("Interpolation, overlapping updates, teleport and reset passed");

// The animal turns in place across the angle wrap while a leg lifts.
// Its foot follows an arc around the body and keeps its full length.
const turning = new AnimalMotion();
const walker = { id: 2, x: 8, z: 4, altitude: 0, angle: Math.PI * 0.75 } as Animal;
function foot(angle: number, lift: number) {
  return new Matrix4().makeRotationY(-angle).setPosition(
    walker.x + Math.cos(angle), lift, walker.z + Math.sin(angle));
}
mesh.setMatrixAt(0, foot(walker.angle, 0));
turning.capture(mesh, [walker.id]);
turning.begin([walker], 100, 300);
walker.angle = -Math.PI * 0.75;
turning.finish([walker]);
mesh.setMatrixAt(0, foot(walker.angle, 1));
turning.bind(mesh, [walker.id]);
turning.draw(250);
const mid = mesh.instanceMatrix.array;
if (Math.abs(mid[0] + 1) > 0.001 || Math.abs(mid[12] - 7) > 0.001 ||
    Math.abs(mid[13] - 0.5) > 0.001 || Math.abs(mid[14] - 4) > 0.001)
  throw new Error("Turn took the long arc or the leg failed to lift halfway");
turning.draw(400);
if (Math.abs(mid[13] - 1) > 0.001) throw new Error("Leg missed its target pose");
