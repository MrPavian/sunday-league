// Euler-Winkel für ein untergeschlagenes Bein: node beinlage.mjs <Repo> <Neigung Hüfte> ux uy uz vx vy vz (Richtung Oberschenkel, Unterschenkel; Seite R = +x)
import { createRequire } from 'node:module'; import { pathToFileURL } from 'node:url'; const [R, lean, ...n] = process.argv.slice(2);
const { Vector3, Matrix4, Quaternion, Euler } = await import(pathToFileURL(createRequire(`${R}/x.js`).resolve('three').replace('three.cjs', 'three.module.js')));
const u = new Vector3(...n.slice(0, 3).map(Number)).normalize(), v = new Vector3(...n.slice(3).map(Number)).normalize(), c = u.dot(v), k = Math.acos(c);
const Y = u.clone().negate(), Z = u.clone().multiplyScalar(c).sub(v).divideScalar(Math.sin(k)), X = Y.clone().cross(Z);
const q = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(X, Y, Z)).premultiply(new Quaternion().setFromEuler(new Euler(+lean, 0, 0)).invert()), e = new Euler().setFromQuaternion(q);
console.log('Oberschenkel', e.x.toFixed(2), e.y.toFixed(2), e.z.toFixed(2), 'Knie', k.toFixed(2));
