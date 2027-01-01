import * as THREE from 'three';

// Unscharfe Kulisse in Wiederholungen (ROADMAP 72 e): Der Platz und alles auf ihm bleibt scharf, was weiter weg steht, wird mit dem Abstand
// zum Spielfeld weicher – wie bei einer Fernsehkamera mit langer Brennweite. Wie weich, schreibt die Nachbearbeitung in den Alphakanal
// (PixelRenderer, uniform soft); hier folgen nur zwei kurze Durchgänge (waagerecht, senkrecht) in der internen Auflösung, und nur, solange
// eine Wiederholung läuft. from/to – ab und bis zu diesem Abstand vom Spielfeldrand nimmt die Unschärfe zu (m). from liegt
// hinter dem Tornetz: Es ist durchscheinend, gemessen wird der Boden dahinter, an der Oberkante bis 4,1 m hinter der Linie.
// radius – größter Umkreis, Anteil der Bildhöhe. Spielwerte.
export const SOFT = { on: false, from: 4.1, to: 7, radius: 0.01 };

const fragment = /* glsl */ `
  uniform sampler2D tSrc; // Alpha: 0 = scharf (Spielfeld, Figuren, Ball) … 1 = weit dahinter
  uniform vec2 reach;     // größter Umkreis in Richtung dieses Durchgangs
  uniform float last;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(tSrc, vUv);
    vec3 sum = c.rgb;
    if (c.a > 0.0) {
      float w = 1.0;
      for (int i = -3; i <= 3; i++) {
        if (i == 0) continue;
        float o = float(i) / 3.0;
        vec4 s = texture2D(tSrc, vUv + reach * o * c.a);
        float a = s.a * exp(-2.0 * o * o); // Scharfes strahlt nicht in die Unschärfe aus
        sum += s.rgb * a;
        w += a;
      }
      sum /= w;
    }
    gl_FragColor = vec4(sum, max(c.a, last)); // am Ende deckend, sonst scheint die Seite durch die Leinwand
    #include <colorspace_fragment>
  }
`;

export class SoftBackdrop {
  constructor() {
    this.uniforms = { tSrc: { value: null }, reach: { value: new THREE.Vector2() }, last: { value: 0 } };
    const material = new THREE.ShaderMaterial({
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: fragment,
      uniforms: this.uniforms,
      depthTest: false,
      depthWrite: false,
    });
    this.scene = new THREE.Scene();
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
    const opts = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthBuffer: false, colorSpace: THREE.SRGBColorSpace };
    this.targets = [new THREE.WebGLRenderTarget(1, 1, opts), new THREE.WebGLRenderTarget(1, 1, opts)];
  }

  // Zeichnet src (fertiges Bild, interne Auflösung) mit unscharfer Kulisse und gibt das Ziel zurück.
  render(renderer, camera, src) {
    const u = this.uniforms;
    this.targets.forEach((target, i) => {
      target.setSize(src.width, src.height);
      u.tSrc.value = src.texture;
      u.reach.value.set(i ? 0 : (SOFT.radius * src.height) / src.width, i ? SOFT.radius : 0);
      u.last.value = i;
      renderer.setRenderTarget(target);
      renderer.render(this.scene, camera);
      src = target;
    });
    return src;
  }
}
