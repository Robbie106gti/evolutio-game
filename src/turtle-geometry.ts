import type { InstancedMesh, MeshStandardMaterial } from "three";

// Map the shields in dome coordinates so the seams follow the shell as it
// grows and breathes. Two staggered rows form a lattice of hexagonal plates.
export function shellPattern(mesh: InstancedMesh) {
  const material = mesh.material as MeshStandardMaterial;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 dome;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n dome = position;",
      );
    shader.fragmentShader =
      "varying vec3 dome;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 p = dome.xz * vec2(2.25,1.86) * (1.28 - dome.y*0.38);
      vec2 grid = vec2(1.0,1.73205);
      vec2 a = mod(p,grid)-grid*0.5;
      vec2 b = mod(p+grid*0.5,grid)-grid*0.5;
      vec2 cell = abs(dot(a,a)<dot(b,b) ? a : b);
      float r = max(cell.x, dot(cell,vec2(0.5,0.866025)));
      float aa = clamp(fwidth(r),0.009,0.08);
      float seam = smoothstep(0.46-aa,0.46+aa,r);
      float border = 1.0-smoothstep(0.01,0.025+aa,abs(r-0.39));
      diffuseColor.rgb *= (1.32-0.72*r)*(1.0-0.77*seam);
      diffuseColor.rgb += vec3(0.105,0.073,0.018)*border;
      diffuseColor.rgb *= 0.76+0.24*smoothstep(0.0,0.35,dome.y);
      `,
      );
  };
}
