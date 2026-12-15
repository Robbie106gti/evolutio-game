import {
  CatmullRomCurve3,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
  type InstancedMesh,
} from "three";
import { CLOSE_ANIMALS } from "./animal-view.ts";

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
  const tube = taperedTube(
    path,
    steps,
    sides,
    (t) => 0.165 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)),
  );
  const split = 12 * sides * 6;
  tube.setDrawRange(tip ? split : 0, tip ? steps * sides * 6 - split : split);
  return tube;
}

export function curvedTail(cat: boolean) {
  const path = new CatmullRomCurve3(
    (cat
      ? [
          [0, 0, 0],
          [-0.29, 0.09, 0],
          [-0.46, 0.46, 0],
          [-0.57, 0.72, 0.05],
          [-0.72, 0.77, 0.07],
          [-0.83, 0.67, 0.09],
        ]
      : [
          [0, 0, 0],
          [-0.19, -0.12, 0.02],
          [-0.48, -0.31, 0.14],
          [-0.77, -0.33, 0.04],
          [-1, -0.31, -0.12],
        ]
    ).map(([x, y, z]) => new Vector3(x, y, z)),
  );
  const steps = 32,
    sides = 8;
  const tube = taperedTube(
    path,
    steps,
    sides,
    (t) =>
      (cat ? 0.067 : 0.038 - 0.024 * t) * Math.sqrt(Math.min(1, (1 - t) * 16)),
  );
  if (cat) {
    const colors = [];
    for (let i = 0; i <= steps; i++) {
      const shade = i >= 27 || i % 7 < 3 ? 0.32 : 1;
      for (let j = 0; j <= sides; j++) colors.push(shade, shade, shade);
    }
    tube.setAttribute("color", new Float32BufferAttribute(colors, 3));
  }
  return tube;
}

function taperedTube(
  path: CatmullRomCurve3,
  steps: number,
  sides: number,
  radiusAt: (t: number) => number,
) {
  const tube = new TubeGeometry(path, steps, 1, sides, false);
  const positions = tube.attributes.position;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      center = path.getPointAt(t);
    const radius = radiusAt(t);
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
  return tube;
}

// Project inherited spots onto the actual coat, including while it breathes.
// Only the bounded close-up batch uses this extra per-instance attribute.
export function coatPattern(mesh: InstancedMesh) {
  const patterns = new InstancedBufferAttribute(
    new Float32Array(CLOSE_ANIMALS * 3),
    3,
  );
  mesh.geometry.setAttribute("pattern", patterns);
  const mat = mesh.material as MeshStandardMaterial;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec3 pattern; varying vec3 spots; varying vec3 coatPoint;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      spots = pattern;
      coatPoint = position;
      `,
      );
    shader.fragmentShader =
      "varying vec3 spots; varying vec3 coatPoint;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      float index = floor(coatPoint.x / 0.29 + (spots.x-1.0)*0.5 + 0.5);
      float center = (index-(spots.x-1.0)*0.5)*0.29;
      float offset = mod(index, 2.0)*0.18 - 0.09;
      vec2 delta = vec2((coatPoint.x-center)/0.124,(coatPoint.z-offset)/0.48);
      if (spots.z > 1.5) {
        // A wolf's dark saddle fades into pale flanks.
        float edge = 0.48 - 0.06*spots.x + 0.36*coatPoint.x + 0.09*sin(coatPoint.x*12.0);
        diffuseColor.rgb *= mix(1.25,0.33,smoothstep(edge-0.22,edge+0.22,coatPoint.y));
      } else if (spots.z > 0.5) {
        float y = coatPoint.y;
        float stripe = abs(fract((coatPoint.x+0.09*sin(4.0*y)+0.14*y)*(2.0+spots.x*0.53))-0.5);
        float width = max(0.0,(0.14+0.08*y)*spots.y);
        diffuseColor.rgb *= 1.0 - 0.74*(1.0-smoothstep(width,width+0.04,stripe))*smoothstep(-0.44,0.25,y);
      } else if (coatPoint.y>0.0 && index>=0.0 && index<spots.x)
        diffuseColor.rgb *= mix(0.39,1.0,smoothstep(0.87,1.0,length(delta)/max(0.1,spots.y)));
      `,
      );
  };
}
