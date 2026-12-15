import {
  CatmullRomCurve3,
  InstancedBufferAttribute,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
  type InstancedMesh,
} from "three";
import { CLOSE_MAMMALS } from "./animal-view.ts";

// Both colour regions share the same curve and boundary ring. Tail movement
// uses instance transforms, so this geometry is built just once per scene.
export function tailGeometry(tip: boolean) {
  const path = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(-0.36, -0.13, 0),
    new Vector3(-0.71, -0.115, 0),
    new Vector3(-1, 0.075, 0),
  ]);
  const steps = 16,
    sides = 10;
  const tube = new TubeGeometry(path, steps, 1, sides, false);
  const positions = tube.attributes.position;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      center = path.getPointAt(t);
    const radius = 0.165 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      const v = new Vector3()
        .fromBufferAttribute(positions, k)
        .sub(center)
        .multiplyScalar(radius)
        .add(center);
      positions.setXYZ(k, v.x, v.y, v.z);
    }
  }
  tube.computeVertexNormals();
  const normals = tube.attributes.normal;
  for (let i = 0; i <= steps; i++) {
    const k = i * (sides + 1);
    const n = new Vector3()
      .fromBufferAttribute(normals, k)
      .add(new Vector3().fromBufferAttribute(normals, k + sides))
      .normalize();
    normals.setXYZ(k, n.x, n.y, n.z);
    normals.setXYZ(k + sides, n.x, n.y, n.z);
  }
  const split = 12 * sides * 6;
  tube.setDrawRange(tip ? split : 0, tip ? steps * sides * 6 - split : split);
  return tube;
}

// Project inherited spots onto the actual coat, including while it breathes.
// Only the bounded close-up batch uses this extra per-instance attribute.
export function coatPattern(mesh: InstancedMesh) {
  const patterns = new InstancedBufferAttribute(
    new Float32Array(CLOSE_MAMMALS * 2),
    2,
  );
  mesh.geometry.setAttribute("pattern", patterns);
  const mat = mesh.material as MeshStandardMaterial;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec2 pattern; varying vec2 spots; varying vec3 coatPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      spots = pattern;
      coatPoint = position;
      `,
      );
    shader.fragmentShader =
      "varying vec2 spots; varying vec3 coatPoint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float index = floor(coatPoint.x / 0.29 + (spots.x-1.0)*0.5 + 0.5);
      float center = (index-(spots.x-1.0)*0.5)*0.29;
      float offset = mod(index, 2.0)*0.18 - 0.09;
      vec2 delta = vec2((coatPoint.x-center)/0.124,(coatPoint.z-offset)/0.48);
      if (coatPoint.y>0.0 && index>=0.0 && index<spots.x)
        diffuseColor.rgb *= mix(0.39,1.0,smoothstep(0.87,1.0,length(delta)/max(0.1,spots.y)));
      `,
      );
  };
}
