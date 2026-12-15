import * as THREE from "three";
import type { Animal } from "./model.ts";
import { larvalStage } from "./insect-incubation.ts";

const egg = new THREE.Color("#f8e6bc"),
  buried = new THREE.Color("#978363"),
  jelly = new THREE.Color("#9cc8ba"),
  embryo = new THREE.Color("#304b41"),
  skin = new THREE.Color("#465e41"),
  fin = new THREE.Color("#759b82"),
  ink = new THREE.Color("#161c1a"),
  glint = new THREE.Color("#fffdfa");

// The same instance batch represents eggs and feeding larvae. Keep the
// originating egg index on every piece for nest selection.
export class NurseryModels {
  mesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshStandardMaterial(),
    768,
  );
  indices: number[] = [];
  private shape = new THREE.Object3D();
  private base = new THREE.Object3D();
  constructor(scene: THREE.Scene, gallery=false) {
    if(gallery) this.mesh.geometry=new THREE.SphereGeometry(1,20,14);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, egg);
    scene.add(this.mesh);
  }
  begin() {
    this.mesh.count = 0;
    this.indices.length = 0;
  }
  private oval(
    i: number,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    tint: THREE.Color,
    yaw = 0,
    pitch = 0,
  ) {
    const mesh = this.mesh;
    if (mesh.count === mesh.instanceMatrix.count) {
      const capacity = mesh.count * 2;
      mesh.dispose();
      const matrices = new THREE.InstancedBufferAttribute(
        new Float32Array(capacity * 16),
        16,
      );
      matrices.array.set(mesh.instanceMatrix.array);
      const colors = new THREE.InstancedBufferAttribute(
        new Float32Array(capacity * 3),
        3,
      );
      colors.array.set(mesh.instanceColor!.array);
      mesh.instanceMatrix = matrices;
      mesh.instanceColor = colors;
    }
    this.shape.position.set(x, y, z);
    this.shape.scale.set(sx, sy, sz);
    this.shape.rotation.set(0, yaw, pitch);
    this.shape.updateMatrix();
    this.shape.matrix.premultiply(this.base.matrix);
    this.indices.push(i);
    mesh.setMatrixAt(mesh.count, this.shape.matrix);
    mesh.setColorAt(mesh.count++, tint);
  }
  draw(
    i: number,
    a: Animal,
    fraction: number,
    x: number,
    y: number,
    z: number,
    scale: number,
    clock: number,
    hidden = false,
    gallery = false,
  ) {
    const frog = a.species === "frog";
    const larva = larvalStage({ embryo: a, age: fraction, duration: 1 });
    this.base.position.set(x, y, z);
    this.base.rotation.set(0, -a.angle, 0);
    this.base.scale.setScalar(scale * (hidden ? 0.4 : 1));
    this.base.updateMatrix();
    if (frog && fraction >= 0.1) {
      const bend = Math.sin(clock * 5 + a.id) * 0.23;
      const growth = 0.68 + 0.32 * fraction;
      this.oval(
        i,
        0.16,
        0,
        0,
        0.374 * growth,
        0.252 * growth,
        0.25 * growth,
        skin,
      );
      this.oval(
        i,
        -0.25,
        0.041,
        bend * 0.35,
        0.342,
        0.139,
        0.081,
        fin,
        bend,
        -0.16,
      );
      this.oval(
        i,
        -0.696,
        0.201,
        bend * 1.27,
        0.32,
        0.08,
        0.042,
        fin,
        bend * 1.21,
        -0.47,
      );
      for (const s of [-1, 1]) {
        this.oval(
          i,
          0.16 + 0.197 * growth,
          0.067 * growth,
          s * 0.189 * growth,
          0.052,
          0.052,
          0.052,
          ink,
        );
        if (gallery)
          this.oval(
            i,
            0.18 + 0.197 * growth,
            0.067 * growth + 0.021,
            s * (0.189 * growth + 0.039),
            0.013,
            0.013,
            0.013,
            glint,
          );
        if (!larva)
          this.oval(
            i,
            -0.056,
            -0.104,
            s * 0.197,
            0.135,
            0.064,
            0.061,
            skin,
            -s * 0.57,
          );
      }
    } else if (frog) {
      // A gallery cluster shows the mass of spawn. Each island embryo
      // contributes exactly one sphere and a dark centre.
      for (let j = 0; j < (gallery ? 11 : 1); j++) {
        const r = 0.184 * Math.sqrt(j),
          dx = r * Math.cos(j * 2.4),
          dz = r * Math.sin(j * 2.4),
          dy = 0.06 * Math.sin(j * 17);
        this.oval(i, dx, dy, dz, 0.176, 0.173, 0.176, jelly);
        this.oval(
          i,
          dx + 0.046,
          dy + 0.061,
          dz + 0.115,
          0.084,
          0.081,
          0.081,
          embryo,
        );
      }
    } else if (larva) {
      for (let j = 0; j < 5; j++) {
        const r = 0.109 - j * 0.009;
        this.oval(
          i,
          0.25 - j * 0.127,
          Math.sin(j + clock * 4) * 0.054,
          0,
          r * 1.18,
          r,
          r,
          j === 0 ? skin : egg,
        );
      }
    } else if (
      (a.species === "fly" || a.species === "mosquito") &&
      fraction > 0.5
    ) {
      // Once feeding stops the larva curls into a compact pupa.
      this.oval(i, 0, 0, 0, 0.236, 0.143, 0.14, skin, 0, -0.34);
      this.oval(i, 0.133, -0.053, 0, 0.142, 0.151, 0.145, embryo);
    } else {
      const r = gallery ? 0.256 : 0.16;
      this.oval(
        i,
        0,
        0,
        0,
        r,
        r * (a.species === "bird" ? 1.27 : 1),
        r,
        hidden ? buried : egg,
      );
    }
  }
  finish() {
    this.mesh.instanceMatrix.clearUpdateRanges();
    this.mesh.instanceColor!.clearUpdateRanges();
    this.mesh.visible = this.mesh.count > 0;
    if (!this.mesh.visible) return;
    this.mesh.instanceMatrix.addUpdateRange(0, this.mesh.count * 16);
    this.mesh.instanceColor!.addUpdateRange(0, this.mesh.count * 3);
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
  }
}
