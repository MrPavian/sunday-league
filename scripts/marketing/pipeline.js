// Bildaufbau des Spiels (PixelRenderer) für eine perspektivische Kamera: Im Spiel ist die Kamera orthografisch, ein Plakat
// braucht Tiefe. Geändert wird nur die Umrechnung der Tiefe im Post-Shader – Kanten, Kontaktschatten, Flutlicht, Farbkorrektur
// und Raster bleiben die des Spiels. Dazu der gemalte Abendhimmel (sky.js) statt der einfarbigen Fläche.
import * as THREE from 'three';

const swap = (src, from, to) => {
  if (!src.includes(from)) throw new Error(`Post-Shader geändert, Stelle fehlt: ${from.slice(0, 60)}`);
  return src.replace(from, to);
};

export function patchPixel(pixel) {
  if (pixel.__poster) return;
  pixel.__poster = true;
  const mat = pixel.postMaterial;
  let f = mat.fragmentShader;
  f = swap(f, 'return cameraNear + texture2D(tDepth, uv).x * (cameraFar - cameraNear);', `float zz = texture2D(tDepth, uv).x * 2.0 - 1.0;
    return 2.0 * cameraNear * cameraFar / (cameraFar + cameraNear - zz * (cameraFar - cameraNear));`);
  f = swap(f, 'varying vec2 vUv;', 'uniform sampler2D tSky;\n  uniform vec3 beamColor;\n  uniform vec4 beams[4];\n  uniform vec4 beamDir[4];\n  uniform int beamCount;\n  varying vec2 vUv;');
  f = swap(f, 'vec2 px = frustum * texel;', 'vec2 px = frustum * texel * getDepth(vUv);');
  f = swap(f, 'bool sky = d > cameraFar * 0.999;', 'bool sky = d > cameraFar * 0.98;');
  // Ebenen sind perspektivisch in 1/d gerade: Fehler und Silhouette darüber messen.
  for (const [a, b] of [['L', 'L'], ['R', 'R'], ['D', 'D'], ['U', 'U']]) f = swap(f, `float err${a} = abs(d${b}2 - 2.0 * d${b} + d);`, `float err${a} = abs(1.0 / d${b}2 - 2.0 / d${b} + 1.0 / d) * d * d;`);
  f = swap(f, 'vec3 txL = vec3(px.x, 0.0, dL - d);', 'vec2 vp = (uv - 0.5) * frustum;\n    vec3 P0 = vec3(vp * d, -d);\n    vec3 txL = P0 - vec3((vp - vec2(frustum.x * texel.x, 0.0)) * dL, -dL);');
  f = swap(f, 'vec3 txR = vec3(px.x, 0.0, d - dR);', 'vec3 txR = vec3((vp + vec2(frustum.x * texel.x, 0.0)) * dR, -dR) - P0;');
  f = swap(f, 'vec3 tyD = vec3(0.0, px.y, dD - d);', 'vec3 tyD = P0 - vec3((vp - vec2(0.0, frustum.y * texel.y)) * dD, -dD);');
  f = swap(f, 'vec3 tyU = vec3(0.0, px.y, d - dU);', 'vec3 tyU = vec3((vp + vec2(0.0, frustum.y * texel.y)) * dU, -dU) - P0;');
  f = swap(f, 'vec3 pC = vec3((uv - 0.5) * frustum, -d);', 'vec3 pC = vec3((uv - 0.5) * frustum * d, -d);');
  f = swap(f, 'float lap = max(dL + dR - 2.0 * d, 0.0) + max(dD + dU - 2.0 * d, 0.0);', 'float lap = max((2.0 / d - 1.0 / dL - 1.0 / dR) * d * d, 0.0) + max((2.0 / d - 1.0 / dD - 1.0 / dU) * d * d, 0.0);');
  // Himmel: fertig gemalt, ohne Farbkorrektur. Lichtkegel der Masten liegen darüber (nur hinter dem Vordergrund).
  f = swap(f, '// Weiche Schulter statt', `if (sky) c = pow(texture2D(tSky, vUv).rgb, vec3(2.2));
    for (int i = 0; i < 4; i++) {
      if (i >= beamCount) break;
      vec2 q = (vUv - beams[i].xy) * vec2(resolution.x / resolution.y, 1.0);
      float along = dot(q, beamDir[i].xy) / beams[i].z;
      if (along <= 0.0 || along >= 1.0) continue;
      float off = abs(dot(q, vec2(-beamDir[i].y, beamDir[i].x)));
      float wide = beamDir[i].z + beamDir[i].w * along;
      float k = (1.0 - smoothstep(wide * 0.35, wide, off)) * (1.0 - along) * (1.0 - along) * beams[i].w * smoothstep(7.0, 13.0, d);
      c += beamColor * floor(k * 10.0 + bay) / 10.0;
    }
    // Weiche Schulter statt`);
  mat.fragmentShader = f;
  Object.assign(mat.uniforms, {
    tSky: { value: null },
    beamColor: { value: new THREE.Color(1, 0.93, 0.76) },
    beams: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    beamDir: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
    beamCount: { value: 0 },
  });
  mat.needsUpdate = true;
}

// Perspektivische Kamera mit den Angaben, die der Bildaufbau erwartet (Fenster je Meter Tiefe).
export function posterCamera({ pos, look, fov, roll = 0 }, aspect) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.25, 420);
  cam.position.set(...pos);
  cam.lookAt(...look);
  cam.rotateZ(roll);
  cam.updateMatrixWorld(true);
  const t = Math.tan((fov * Math.PI) / 360);
  Object.assign(cam, { left: -t * aspect, right: t * aspect, top: t, bottom: -t });
  return cam;
}
