/* The backpack at the summit and the things that come out of it: a small still life, lit by the lantern beside it.
   It is drawn on top of the forest with its own lights, so its shadows cost the rest of the walk nothing.
   Everything is life-size, in metres. */
import {layout, paint as written} from './notebook.js';
export async function makeBag(T, gl, {things, spots, inward: s, lampAt, ground, phone, wishes, first}) {
/* Making it all takes a second or two, so it is done in small pieces while the visitor walks */
let due = performance.now(); const rest = async () => { if (performance.now() - due > 7) { await new Promise(ok => setTimeout(ok, 9)); due = performance.now(); } };
await Promise.all(['500 60px Caveat', '500 60px Fraunces'].map(f => document.fonts?.load(f))).catch(() => {});
const V = (x, y, z) => new T.Vector3(x, y, z), ss = T.MathUtils.smoothstep, TAU = Math.PI * 2;
let seed = 77; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
const scene = new T.Scene(), set = new T.Group(); scene.add(set);
gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;      // only this scene casts shadows

/* ---------- Small tools ---------- */
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483629); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
function noise(x, y, z = 0) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), m = (p, q, k) => p + (q - p) * k, at = (i, j, k) => hash(X + i, Y + j, Z + k);
  return m(m(m(at(0, 0, 0), at(1, 0, 0), a), m(at(0, 1, 0), at(1, 1, 0), a), b), m(m(at(0, 0, 1), at(1, 0, 1), a), m(at(0, 1, 1), at(1, 1, 1), a), b), c) * 2 - 1; }
const rough = (x, y, z = 0, n = 4) => { let v = 0, a = .5; for (let i = 0; i < n; i++) { v += a * noise(x, y, z); x = x * 2.03 + 9.1; y = y * 2.03 + 3.7; z = z * 2.03 + 5.3; a *= .5; } return v; };
/* Paint a texture pixel by pixel: f(u, v) gives [r, g, b] from 0 to 255 */
async function paint(w, h, f, {tile = false, data = false} = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) { await rest(); for (let x = 0; x < w; x++) { const p = f(x / w, 1 - y / h, x, y), i = (y * w + x) * 4; im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = 255; } } g.putImageData(im, 0, 0);
  const t = new T.CanvasTexture(c); t.colorSpace = data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = 8; if (tile) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
const grey = v => [v, v, v];
const mesh = (g, m, home = set) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; home.add(o); return o; };
/* A flat grid bent into any shape: at(u, v) gives the point */
function skin(nu, nv, at, closed = false) { const g = new T.PlaneGeometry(1, 1, nu, nv); bend(g, at, closed); return g; }
function bend(g, at, closed = false) { const a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) { const p = at(u.getX(i), u.getY(i)); a.setXYZ(i, p.x, p.y, p.z); } a.needsUpdate = true; g.computeVertexNormals();
  if (closed) { const n = g.attributes.normal, nu = g.parameters.widthSegments, nv = g.parameters.heightSegments, v = V(0, 0, 0); for (let r = 0; r <= nv; r++) { const i = r * (nu + 1), j = i + nu; v.set(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize(); n.setXYZ(i, v.x, v.y, v.z); n.setXYZ(j, v.x, v.y, v.z); } } g.computeBoundingSphere(); return g; }
/* A strap or handle: an oval or flat cross-section carried along a curve. wide lies along `across`. */
function sweep(curve, n, size, across, m = 20, square = 1) { return skin(m, n, (u, v) => { const c = curve.getPointAt(v), t = curve.getTangentAt(v), b = across.clone().addScaledVector(t, -across.dot(t)).normalize(), k = b.clone().cross(t).normalize(), [w, h] = size(v), q = u * TAU, C = Math.cos(q), S = Math.sin(q), p = 1 / square; return c.addScaledVector(b, w * Math.sign(C) * Math.pow(Math.abs(C), p)).addScaledVector(k, h * Math.sign(S) * Math.pow(Math.abs(S), p)); }, true); }

/* ---------- Light ----------
   The lantern above and just behind, a breath of moonlight from the front, and something for glaze and brass to reflect. */
const key = new T.SpotLight(0xffae62, 0, 5, .44, 1, 1.8); key.castShadow = true; key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); key.shadow.camera.near = .25; key.shadow.camera.far = 3; key.shadow.radius = phone ? 3 : 5; key.shadow.bias = -.0006; key.shadow.normalBias = .004; set.add(key, key.target);
const moon = new T.DirectionalLight(0x9fc4ea, .5), near = new T.PointLight(0xffc48a, 0, 1.6, 2), sky = new T.HemisphereLight(0x7f9fc4, 0x2a1c12, .35); set.add(moon, moon.target, near, sky);
{ const room = new T.Scene(), box = (x, y, z, w, h, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){gl_FragColor=vec4(mix(vec3(.05,.035,.025),mix(vec3(.09,.14,.21),vec3(.02,.035,.07),smoothstep(0.,.7,d.y)),smoothstep(-.1,.12,d.y)),1.);}'})));
  box(-s * 1.6, 5, -3, 1.5, 2.2, 0xffa552, 16); box(s * 5, 4, 5, 3, 5, 0x9fc4ea, .9); box(-s * 6, 2.5, 4, 1.2, 5, 0xffc48a, .8);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .02, .1, 50).texture; pm.dispose(); }

/* ---------- The backpack: waxed canvas, leather and brass ---------- */
const weaveB = await paint(256, 256, (u, v, x, y) => { const w = Math.sin(x * Math.PI / 4), h = Math.sin(y * Math.PI / 4), over = ((x >> 2) + (y >> 2)) & 1; return grey(120 + (over ? 62 * Math.abs(w) : 48 * Math.abs(h)) + 24 * hash(x, y, 3)); }, {tile: true, data: true}); weaveB.repeat.set(5, 6);
const clothT = await paint(512, 512, (u, v) => { const a = rough(u * 5, v * 5, 2, 5), wear = ss(rough(u * 11, v * 11, 8, 4), .1, .5), k = 1 + a * .42 + wear * .16; return [150 * k, 122 * k, 78 * k]; });
const hideT = await paint(256, 256, (u, v) => { const k = 1 + rough(u * 8, v * 8, 4, 5) * .7; return [120 * k, 66 * k, 34 * k]; }, {tile: true}), hideB = await paint(256, 256, (u, v) => grey(128 + rough(u * 40, v * 40, 6, 3) * 130), {tile: true, data: true});
const cloth = new T.MeshStandardMaterial({map: clothT, bumpMap: weaveB, bumpScale: 1.4, roughness: .86, side: T.DoubleSide, envMapIntensity: .7}), hide = new T.MeshStandardMaterial({map: hideT, bumpMap: hideB, bumpScale: 1.2, roughness: .52, envMapIntensity: 1}), brass = new T.MeshStandardMaterial({color: 0xb98a45, metalness: 1, roughness: .34}), dark = new T.MeshStandardMaterial({color: 0x120d08, roughness: 1, side: T.DoubleSide, envMapIntensity: .15});
const pack = new T.Group(); set.add(pack);
const W = .155, D = .092, H = .37;                      // half width, half depth, height
/* The sack: a soft box, fuller at the bottom, gathered towards its mouth, creased where the canvas folds */
const sack = (u, v, out = 0) => { const q = u * TAU, C = Math.cos(q), S = Math.sin(q), p = .5, y = v * H, belly = 1 + .10 * Math.sin(Math.min(1, v * 1.25) * Math.PI) - .16 * ss(v, .74, 1) - .34 * Math.pow(1 - Math.min(1, v / .1), 2);
  let x = W * belly * Math.sign(C) * Math.pow(Math.abs(C), p), z = D * belly * Math.sign(S) * Math.pow(Math.abs(S), p * 1.15); const l = Math.hypot(x, z) || 1;
  const fold = .010 * rough(x * 13 + 3, y * 9, z * 13, 3) - .010 * Math.pow(1 - Math.abs(noise(x * 8 + y * 13, y * 6 - x * 5, z * 6 + 2)), 5) * ss(v, .12, .3) + .006 * Math.sin(q * 15 + 2 * noise(q * 2, 1)) * ss(v, .8, 1);
  x += x / l * (fold + out); z += z / l * (fold + out); return V(x + .012 * Math.sin(v * 2.4), y - .02 * ss(v, .5, 1) * (1 + S) * .5 + .006 * Math.sin(q * 3) * ss(v, .8, 1), z); };
mesh(skin(phone ? 90 : 150, phone ? 50 : 80, sack, true), cloth, pack);
mesh(skin(60, 6, (u, v) => { const p = sack(u, 1 - v * .24, -.004 - .006 * v); return p; }, true), dark, pack);                                     // inside the mouth
mesh(skin(40, 6, (u, v) => { const p = sack(u, .8, -.006), k = v; return V(p.x * k, p.y, p.z * k); }), dark, pack);
const onSack = (x, v, out) => { let u = .25; for (let i = 0; i < 40; i++) { const p = sack(u, v); u += (p.x - x) * .35; } return sack(u, v, out); };    // a point on the front of the sack, x across and v up
/* A band round the base and the rim, as good bags have */
mesh(skin(110, 8, (u, v) => sack(u, .012 + v * .115, .0035 + .0015 * Math.sin(v * Math.PI)), true), hide, pack);
/* Front pocket */
const pocket = (u, v, k = 0) => { const x = (u - .5) * .20, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u - .5) * 2, 6)) * Math.max(0, 1 - Math.pow(Math.abs(v - .5) * 2, 8)), .4), p = onSack(x, .19 + v * .33, 0); return p.add(V(0, 0, .002 + (.030 + k) * e + .005 * rough(u * 5, v * 5, 11, 3) * e)); };
mesh(skin(36, 30, pocket), cloth, pack);
mesh(skin(36, 14, (u, v) => { const w = .5 + (u - .5) * 1.06, p = pocket(Math.min(1, Math.max(0, w)), .62 + .40 * v, .006); return p.add(V((w - .5) * .004, .002, .004 + .006 * Math.sin(v * Math.PI) - .003 * (1 - v))); }), cloth, pack);
/* Buckles and straps */
const buckle = (home, w = .013) => { const g = new T.Group(), t = .0016; for (const [a, b] of [[[-w, -w], [w, -w]], [[w, -w], [w, w]], [[w, w], [-w, w]], [[-w, w], [-w, -w]], [[0, -w], [0, w * .9]]]) { const A = V(a[0], a[1], 0), B = V(b[0], b[1], 0), m = new T.Mesh(new T.CapsuleGeometry(t, A.distanceTo(B), 4, 10), brass); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); m.castShadow = true; g.add(m); } home.add(g); return g; };
const strip = (pts, w, h = .0017) => sweep(new T.CatmullRomCurve3(pts), 40, () => [w, h], V(1, 0, 0), 16, 3);
{ const x = 0, at = v => pocket(.5 + x, v, .013); mesh(strip([at(.98), at(.8), at(.6), at(.42), at(.24)], .0085), hide, pack); const b = buckle(pack, .0115), p = at(.46); b.position.copy(p).add(V(0, 0, .004)); }
/* The two closing straps hang loose from the front, because the bag is open */
for (const x of [-.072, .072]) { const at = (v, o) => onSack(x, v, o); mesh(strip([at(.6, .003), at(.66, .006), at(.73, .007), at(.79, .006)], .0085), hide, pack); const b = buckle(pack); b.position.copy(at(.75, .012)); b.rotation.x = -.12; }
/* The lid: canvas hinged along the back edge. o = 0 closed over the front, 1 thrown back. */
const lidG = new T.PlaneGeometry(1, 1, 40, 36), lidShape = o => (u, v) => { const L = .30, x = (u - .5) * 2, n = 24; let y = H - .008, z = -D * .86, a, i = 0; const t = v * n, ds = L / n;
  for (; i < t; i++) { const k = i / n, shut = .42 - 2.05 * ss(k, .30, .72), back = Math.PI * .62 + 2.15 * ss(k, .02, .42); a = shut + (back - shut) * o; const st = Math.min(1, t - i) * ds; z += Math.cos(a) * st; y += Math.sin(a) * st; }
  const curl = Math.pow(Math.abs(x), 3), nx = -Math.sin(a || .4), ny = Math.cos(a || .4), puff = .010 * rough(x * 2.2 + 5, v * 4, 3, 3) + .012 * (1 - x * x) * Math.sin(Math.min(1, v * 1.3) * Math.PI) - .022 * curl;
  return V(x * (W * .93 + .012 * v) * (1 - .10 * Math.pow(v, 8)), y + ny * puff, z + nx * puff); };
bend(lidG, lidShape(1)); const lid = mesh(lidG, cloth, pack);
const tongues = [-.47, .47].map(x => { const g = new T.PlaneGeometry(1, 1, 6, 26), m = mesh(g, hide.clone(), pack); m.material.side = T.DoubleSide; m.userData.x = x; return m; });
let lidWas = -1; function openLid(o) { if (Math.abs(o - lidWas) < .002) return false; lidWas = o; bend(lidG, lidShape(o)); const f = lidShape(o); for (const m of tongues) bend(m.geometry, (u, v) => { const w = m.userData.x + (u - .5) * .115, k = .25 + v * .86, p = f(.5 + w / 2, Math.min(1, k)), e = .012; const q = f(.5 + w / 2, Math.min(1, k) - e), n = V(0, p.z - q.z, -(p.y - q.y)).normalize(), d = p.clone().sub(q).normalize(); if (k > 1) p.addScaledVector(d, (k - 1) * .30); return p.addScaledVector(n, -.0035); }); return true; }
/* Carrying straps, slumped to one side, and the loop it hangs from */
for (const x of [-1, 1]) mesh(sweep(new T.CatmullRomCurve3([V(x * .05, H * .9, -D * 1.02), V(x * .13, H * .82, -D * 1.45), V(x * .205, H * .5, -D * 1.1), V(x * .20, H * .16, -D * .5), V(x * .145, .022, -D * .62)]), 60, () => [.017, .0032], V(.35, 0, 1), 16, 3), hide, pack);
/* The drawcord at its mouth */
{ const pts = []; for (let i = 0; i < 40; i++) pts.push(sack(i / 40, .945, .0035)); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 160, .0026, 8, true), new T.MeshStandardMaterial({color: 0xb9a67e, roughness: .9}), pack);
  for (const x of [-.012, .010]) { const a = onSack(x, .945, .004), k = x < 0 ? -1 : 1; mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().add(V(k * .012, -.028, .012)), a.clone().add(V(k * .008, -.07, .010)), a.clone().add(V(k * .016, -.105, .009))]), 30, .0024, 8), new T.MeshStandardMaterial({color: 0xb9a67e, roughness: .9}), pack); } }

openLid(1);
/* A twin of it, open and empty, for the start of the walk. It has its own copies of the materials, because it is lit by other lights. */
if (first) { const own = new Map(), twin = pack.clone(); twin.traverse(o => { if (!o.isMesh) return; if (!own.has(o.material)) { const m = o.material.clone(); m.envMap = scene.environment; m.envMapIntensity = (m.envMapIntensity ?? 1) * .7; own.set(o.material, m); } o.material = own.get(o.material); o.geometry = o.geometry.clone(); o.castShadow = o.receiveShadow = false; }); first(twin); }

/* ---------- The rock ---------- */
/* Its grain is worked out from where each point is, so it never stretches or blurs up close */
const grain = (() => { const n = 64, d = new Uint8Array(n * n * n); let k = 1977; for (let i = 0; i < d.length; i++) { k = (k + 0x6D2B79F5) | 0; let q = Math.imul(k ^ k >>> 15, 1 | k); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; d[i] = (q ^ q >>> 14) >>> 24; }
  const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
const plainM = new T.MeshStandardMaterial({color: 0x2f3a4b, roughness: .95, envMapIntensity: .5});      // the same rock, for when it's about to be blurred anyway
const stoneM = new T.MeshStandardMaterial({color: 0x8ea3c4, roughness: .93, envMapIntensity: .5});
stoneM.onBeforeCompile = h => {
  h.uniforms.grain = {value: grain};
  h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
  h.fragmentShader = h.fragmentShader.replace('#include <common>', `#include <common>
  varying vec3 vP;uniform highp sampler3D grain;
  float nn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return texture(grain,(i+f+.5)/64.).r;}
  float ff(vec3 p){float v=0.,a=.5;for(int i=0;i<${phone ? 4 : 5};i++){v+=a*nn(p);p=p*2.07+vec3(3.1,1.7,5.3);a*=.52;}return v;}`)
   .replace('#include <color_fragment>', `float big=ff(vP*7.),mid=ff(vP*34.+4.),fine=nn(vP*430.),tiny=nn(vP*980.+7.),crack=(1.-smoothstep(0.,.012,abs(ff(vP*vec3(2.1,2.1,3.4)+9.)-.5)))*smoothstep(.42,.62,ff(vP*3.+2.));
    float lichen=smoothstep(.60,.70,ff(vP*11.+20.))*smoothstep(.35,.6,mid),speck=smoothstep(.74,.86,fine)-.8*smoothstep(.76,.88,tiny);
    vec3 st=mix(vec3(.034,.040,.052),vec3(.105,.112,.128),smoothstep(.25,.75,big*.55+mid*.5));st*=1.+.30*speck;st*=1.-.45*crack;st=mix(st,mix(vec3(.07,.085,.06),vec3(.14,.155,.115),mid)*(.75+.5*fine),lichen*.7);diffuseColor.rgb*=st;`)
   .replace('#include <normal_fragment_maps>', `float hgt=(mid*.0062+fine*.0009+tiny*.0004-crack*.004+lichen*(.0012+.0016*tiny));vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);vec3 gr=sign(dt)*(dFdx(hgt)*r1+dFdy(hgt)*r2);normal=normalize(abs(dt)*normal-gr);`);
};
const RX = .98, RZ = .78;
const rock = mesh(await (async () => { const g = new T.IcosahedronGeometry(1, phone ? 28 : 44), a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) { if (!(i & 255)) await rest(); let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const k = 1 + .16 * rough(x * 1.5 + 4, y * 1.5, z * 1.5, 3) + .05 * rough(x * 6, y * 6, z * 6, 3); const under = 1 + .22 * Math.min(1, Math.max(0, -y * 1.6)); x *= RX * k * under; z *= RZ * k * under; y *= .5 * k;
    const lid = (.012 * rough(x * 5, 2, z * 5, 3) + .004 * rough(x * 22, 5, z * 22, 3)) * (.04 + .96 * ss(Math.hypot(x / 1.25, z - .10), .30, .50)); if (y > 0) y = lid - .16 * Math.pow(Math.max(0, Math.hypot(x / RX, z / RZ) - .66) / .4, 2) ; else y = y * 1.5 - .16 + lid; a.setXYZ(i, x, y, z); u.setXY(i, x * 1.1 + .5 + y * .4, z * 1.1 + .5 - y * .7); }
  g.computeVertexNormals(); return g; })(), stoneM);
/* smooth the rock's facets: vertices that share a place share a normal */
{ const g = rock.geometry, a = g.attributes.position, n = g.attributes.normal, m = new Map(); for (let i = 0; i < a.count; i++) { const k = `${a.getX(i).toFixed(4)},${a.getY(i).toFixed(4)},${a.getZ(i).toFixed(4)}`, o = m.get(k) || [0, 0, 0]; o[0] += n.getX(i); o[1] += n.getY(i); o[2] += n.getZ(i); m.set(k, o); } for (let i = 0; i < a.count; i++) { const o = m.get(`${a.getX(i).toFixed(4)},${a.getY(i).toFixed(4)},${a.getZ(i).toFixed(4)}`), l = Math.hypot(...o) || 1; n.setXYZ(i, o[0] / l, o[1] / l, o[2] / l); } }

/* ---------- The travel tumbler: powder-coated steel, bare metal at the rim and foot, a dark lid that slides open. No brand. ---------- */
async function tumbler() {
  const g = new T.Group(), n = 90;
  /* A turned shape: pts are [radius, height], from the bottom up */
  const turned = (pts, m, material, home = g) => { const c = new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getSpacedPoints(m), b = skin(140, m, (u, v) => { const p = c[Math.round(v * m)], q = u * TAU; return V(Math.cos(q) * p.x, p.y, -Math.sin(q) * p.x); }, true); return mesh(b, material, home); };
  /* What it reflects: the lantern as a warm streak down one side, the moonlit clearing down the other, and dark trees between */
  const room = new T.Scene(), pane = (deg, y, w, h, c, k) => { const q = deg * Math.PI / 180, m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide})); m.position.set(Math.sin(q) * 6 * s, y, Math.cos(q) * 6); m.lookAt(0, y, 0); room.add(m); };
  room.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){gl_FragColor=vec4(mix(vec3(.085,.055,.036),vec3(.030,.045,.080),smoothstep(-.35,.30,d.y)),1.);}'})));
  pane(-62, -1, 1.5, 13, 0xffb066, 5.2); pane(-88, -1, 1.2, 13, 0xffa552, 1.5); pane(58, -1, 2.6, 13, 0xa9c8ea, 1.15); pane(18, -1, 1.0, 13, 0x0a0a0c, .3); pane(178, 3.4, 5, 2.2, 0xffb676, 1.5);
  const pm = new T.PMREMGenerator(gl), envMap = pm.fromScene(room, .012, .1, 50).texture; pm.dispose();
  /* The coat: a fine, even orange-peel, rubbed a little smoother where it is held, with a few small scuffs near the foot */
  const scuffs = Array.from({length: 26}, () => [R(), Math.pow(R(), 2.4) * .5 + .012, rr(.004, .018), rr(-.9, .9), rr(.0006, .0014)]);
  const scuff = (u, v) => { let m = 0; for (const [a, b, l, tilt, w] of scuffs) { const x = (u - a) * 1.6, y = v - b, p = x + y * tilt, d = y - x * tilt; if (Math.abs(p) < l) m = Math.max(m, (1 - ss(Math.abs(d), w * .4, w)) * (1 - Math.abs(p) / l)); } return m; };
  const round = (u, k, y) => [Math.cos(u * TAU) * k, Math.sin(u * TAU) * k, y];
  const coatT = await paint(1024, 512, (u, v) => { const [a, b, c] = round(u, 1.6, v * 5), k = 1 + rough(a, b, c, 4) * .07 - .16 * Math.exp(-v * 26), m = scuff(u, v) * .55; return [[204, 128], [188, 118], [164, 104]].map(([p, q]) => p * k + (q - p * k) * m); });
  const coatR = await paint(512, 256, (u, v) => { const [a, b, c] = round(u, 2.2, v * 6), held = Math.exp(-Math.pow((v - .62) / .24, 2)); return [0, 148 - 26 * held + rough(a, b, c, 4) * 44, 0]; }, {data: true});
  const peel = await paint(512, 512, (u, v) => grey(128 + noise(u * 128, v * 128, 2) * 62 + noise(u * 61, v * 61, 5) * 34), {tile: true, data: true}); peel.repeat.set(9, 6);
  const coat = new T.MeshPhysicalMaterial({map: coatT, roughnessMap: coatR, roughness: 1, bumpMap: peel, bumpScale: .34, envMap, envMapIntensity: .42});
  /* Brushed steel: the lines run round it */
  const lines = await paint(256, 512, (u, v, x, y) => grey(128 + (hash(1, y, 4) - .5) * 120 + noise(u * 5, y * .9, 8) * 60), {tile: true, data: true});
  const steel = new T.MeshStandardMaterial({color: 0xc9c6c0, metalness: 1, roughness: .24, bumpMap: lines, bumpScale: .10, envMap, envMapIntensity: 1.15});
  turned([[0, .0012], [.0290, .0012], [.0318, .0004], [.0331, .0012], [.0336, .0034], [.0338, .0080], [.0338, .0100]], 40, steel);
  turned([[.0336, .0092], [.0342, .0097], [.0344, .0108], [.0350, .0250], [.0366, .0560], [.0388, .0950], [.0408, .1300], [.0416, .1445], [.0416, .1459], [.0410, .1465]], 90, coat);
  turned([[.0408, .1455], [.0411, .1475], [.0415, .1540], [.0418, .1580], [.0420, .1596]], 24, steel);
  /* The lid */
  const grit = await paint(256, 256, (u, v) => grey(128 + noise(u * 90, v * 90, 7) * 70), {tile: true, data: true}); grit.repeat.set(5, 2);
  const plastic = new T.MeshPhysicalMaterial({color: 0x0d0f13, roughness: .40, specularIntensity: .55, specularColor: 0xb9cdf0, bumpMap: grit, bumpScale: .22, envMap, envMapIntensity: 1.1}), rubber = new T.MeshStandardMaterial({color: 0x0b0b0c, roughness: .8});
  turned([[.0412, .1590], [.0419, .1594], [.0421, .1602], [.0416, .1610]], 12, rubber);
  turned([[.0414, .1604], [.0428, .1606], [.0436, .1613], [.0439, .1626], [.0439, .1655], [.0438, .1688], [.0433, .1702], [.0423, .1710], [.0409, .1711], [.0398, .1705], [.0391, .1692], [.0385, .1668], [.0374, .1654], [.0355, .1650], [.0250, .1650], [.0120, .1651], [0, .1651]], 110, plastic);
  const deck = new T.Group(); deck.position.y = .1650; deck.rotation.y = s * 2.05; g.add(deck);                       // +z is the side you drink from
  const tile = (w, d, r, h, bevel) => { const sh = new T.Shape(), x = w / 2 - bevel, y = d / 2 - bevel; r = Math.min(r, x, y); sh.moveTo(-x + r, -y); sh.lineTo(x - r, -y); sh.quadraticCurveTo(x, -y, x, -y + r); sh.lineTo(x, y - r); sh.quadraticCurveTo(x, y, x - r, y); sh.lineTo(-x + r, y); sh.quadraticCurveTo(-x, y, -x, y - r); sh.lineTo(-x, -y + r); sh.quadraticCurveTo(-x, -y, -x + r, -y); return new T.ExtrudeGeometry(sh, {depth: Math.max(.0001, h - bevel), bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 10}).rotateX(-Math.PI / 2); };
  const put = (geo, m, x, y, z) => { const o = mesh(geo, m, deck); o.position.set(x, y, z); return o; }, hole = new T.MeshBasicMaterial({color: 0x050302});
  put(tile(.0236, .0126, .0062, .0011, .0005), plastic, 0, -.0002, .0262);                                              // a soft lip round the opening
  put(tile(.0186, .0080, .0040, .0003, .0001), hole, 0, .0010, .0262);
  for (const k of [-1, 1]) put(tile(.0022, .0400, .0010, .0014, .0005), plastic, k * .0125, -.0002, -.0045);             // the rails the slider runs in
  put(tile(.0214, .0250, .0045, .0026, .0009), plastic, 0, 0, .0052);
  for (const z of [-.0036, 0, .0036]) put(tile(.0118, .0015, .0007, .0010, .0004), plastic, 0, .0030, .0052 + z);        // ridges for a thumb
  put(new T.CylinderGeometry(.0011, .0011, .0003, 20), hole, 0, .0002, -.0290);
  /* A thread of steam from the opening, lit by the lantern behind it */
  const steam = new T.Mesh(new T.PlaneGeometry(.075, .15, 1, 1).translate(0, .075, 0), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: {value: 0}, a: {value: 0}},
    vertexShader: 'varying vec2 u;void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy;gl_Position=projectionMatrix*c;}',
    fragmentShader: `varying vec2 u;uniform float t,a;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float y=u.y,x=(u.x-.5)*2.;x+=(n(vec2(y*2.2-t*.30,3.))-.5)*1.2*y+(n(vec2(y*5.-t*.55,9.))-.5)*.34*y;float w=.13+.42*y,s=0.;
      for(int i=0;i<3;i++){float k=float(i),c=(k-1.)*.13*(.4+y)+(n(vec2(y*3.-t*.42+k*7.,k*3.))-.5)*.75*(.10+y);s+=exp(-pow((x-c)/(w*.42),2.))*(.45+.55*n(vec2(x*2.+k,y*4.-t*.6+k*5.)));}
      float e=smoothstep(0.,.08,y)*pow(1.-y,1.5);gl_FragColor=vec4(mix(vec3(1.,.82,.62),vec3(.72,.82,.95),y),s*e*a*.17);}`}));
  steam.position.set(0, .001, .0262); steam.renderOrder = 5; deck.add(steam);
  return {g, w: .150, h: .222, up: .088, pitch: .44, turn: 0, live(t, a) { steam.material.uniforms.t.value = t; steam.material.uniforms.a.value = a; steam.visible = a > .01; }};
}

/* ---------- Paper and pencil ---------- */
const sheetOf = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
function pencil(home, x, z, turn) {
  const g = new T.Group(), L = .135, r = .0036, coat = new T.MeshPhysicalMaterial({color: 0x1d3557, roughness: .38, clearcoat: .5, flatShading: true}), wood = new T.MeshStandardMaterial({color: 0xc79a63, roughness: .8}), lead = new T.MeshStandardMaterial({color: 0x26262a, roughness: .45, metalness: .3});
  const part = (geo, m, y) => { const o = mesh(geo, m, g); o.position.y = y; return o; };
  part(new T.CylinderGeometry(r, r, L, 6), coat, 0); part(new T.CylinderGeometry(r * .98, .0010, .017, 24), wood, -L / 2 - .0085); part(new T.CylinderGeometry(.0011, .0003, .0042, 12), lead, -L / 2 - .0186);
  part(new T.CylinderGeometry(r * 1.02, r * 1.02, .0012, 24), brass, L / 2 - .012); part(new T.CylinderGeometry(r * .9, r * .98, .0016, 24), wood, L / 2 + .0008);
  g.rotation.set(Math.PI / 2, 0, turn, 'YXZ'); g.rotation.set(Math.PI / 2, 0, turn); g.position.set(x, r + .001, z); home.add(g); return g;
}

/* ---------- The passport: a worn navy booklet, gold on the cover, a little open from use ---------- */
async function passport() {
  const g = new T.Group(), w = .088, h = .125, k = phone ? .6 : 1, cw = Math.round(704 * k), ch = Math.round(1000 * k), gold = '#d9ab58';
  const wornAt = (u, v) => { const e = Math.min(u, 1 - u, v, 1 - v) * 9; return ss(1 - e + rough(u * 14, v * 14, 7, 4) * .9, .62, 1.1); };
  const art = (c, tone) => { c.strokeStyle = c.fillStyle = tone; c.textAlign = 'center'; const X = cw / 2, Y = ch * .47, r = cw * .185; c.lineWidth = 5 * k;       // a plain globe: no country's real emblem
    c.font = `500 ${70 * k}px Fraunces,Georgia,serif`; c.letterSpacing = `${13 * k}px`; c.fillText('PASSPORT', X + 6 * k, ch * .20); c.letterSpacing = '0px';
    c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke(); for (const f of [.38, .76]) { c.beginPath(); c.ellipse(X, Y, r * f, r, 0, 0, 7); c.stroke(); } for (const f of [-.55, 0, .55]) { const q = r * Math.sqrt(1 - f * f); c.beginPath(); c.moveTo(X - q, Y + f * r); c.lineTo(X + q, Y + f * r); c.stroke(); } c.beginPath(); c.moveTo(X, Y - r); c.lineTo(X, Y + r); c.stroke();
    c.lineWidth = 3 * k; c.beginPath(); c.arc(X, Y, r * 1.17, 0, 7); c.stroke(); c.lineWidth = 4 * k; const m = cw * .075; c.strokeRect(m, m, cw - 2 * m, ch - 2 * m); };
  const mask = sheetOf(cw, ch, c => { c.fillStyle = '#000'; c.fillRect(0, 0, cw, ch); art(c, '#fff'); }).image.getContext('2d').getImageData(0, 0, cw, ch).data, gilt = (x, y, u, v) => mask[(y * cw + x) * 4] / 255 * (1 - .75 * ss(rough(u * 26, v * 26, 5, 4), .12, .5));
  const skinT = await paint(cw, ch, (u, v, x, y) => { const m = gilt(x, y, u, v), e = wornAt(u, v), n = 1 + rough(u * 7, v * 9, 2, 4) * .5, a = [5 * n + 26 * e, 40 * n + 30 * e, 112 * n + 22 * e]; return [a[0] + (236 - a[0]) * m, a[1] + (186 - a[1]) * m, a[2] + (98 - a[2]) * m]; });
  const shine = await paint(cw, ch, (u, v, x, y) => { const m = gilt(x, y, u, v); return [0, 138 + 40 * rough(u * 9, v * 9, 1, 3) - 58 * m, 235 * m]; }, {data: true}), bump = await paint(512, 512, (u, v) => grey(128 + rough(u * 70, v * 98, 6, 2) * 120 + 26 * Math.sin(u * 420) * Math.sin(v * 600)), {data: true, tile: true});
  const cover = new T.MeshPhysicalMaterial({specularIntensity: .45, specularColor: 0x3f6cff, map: skinT, roughnessMap: shine, metalnessMap: shine, metalness: 1, roughness: 1, bumpMap: bump, bumpScale: .7, envMapIntensity: 1.1}), plainC = new T.MeshPhysicalMaterial({specularIntensity: .45, specularColor: 0x3f6cff, color: 0x002a66, roughness: .6, bumpMap: bump, bumpScale: .7});
  const leafT = await paint(16, 256, (u, v, x, y) => { const l = hash(2, y, 5); return [216 - l * 70, 208 - l * 70, 190 - l * 66]; }), paper = new T.MeshStandardMaterial({map: leafT, roughness: .95});
  const slab = (W2, H2, dep, r) => { const sh = new T.Shape(), y = H2 / 2; sh.moveTo(0, -y); sh.lineTo(W2 - r, -y); sh.quadraticCurveTo(W2, -y, W2, -y + r); sh.lineTo(W2, y - r); sh.quadraticCurveTo(W2, y, W2 - r, y); sh.lineTo(0, y); sh.closePath();
    const q = new T.ExtrudeGeometry(sh, {depth: dep, bevelSize: .0003, bevelThickness: .0003, bevelSegments: 3, curveSegments: 12}), a = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i) / W2, a.getY(i) / H2 + .5); return q.rotateX(-Math.PI / 2); };
  mesh(slab(w, h, .0005, .006), plainC, g);
  /* pages: loose bundles, each lifted a touch more than the one below */
  for (let i = 0; i < 9; i++) { const o = mesh(slab(w - .0018 - .0004 * (i % 3), h - .0022, .00032, .006), paper, g); o.position.y = .0009 + i * .00050; o.rotation.z = .006 * i; }
  const front = new T.PlaneGeometry(1, 1, 40, 30), lid2 = mesh(slab(w, h, .0005, .006), cover, g); front.dispose(); lid2.position.y = .0058; lid2.rotation.z = .085;
  /* the spine */
  mesh(skin(12, 20, (u, v) => { const q = Math.PI * (.5 + u); return V(Math.cos(q) * .0026, .0031 + Math.sin(q) * -.0033, (.5 - v) * h); }), Object.assign(plainC.clone(), {side: T.DoubleSide}), g);
  g.children.forEach(o => o.position.x -= w / 2);
  return {g, w: .13, h: .148, up: .006, pitch: .80, turn: -s * .22};
}

/* ---------- The ghungroo: a pair of Kathak ankle bells, strung on maroon cotton cord and coiled up ---------- */
async function ghungroo() {
  const g = new T.Group(), r = .0082, reach = r + .0024, bells = [];
  /* One string: two turns wound inwards, lying almost flat. tilt lifts one side, where it rests on its neighbour. */
  const coil = (cx, cz, from, way, tilt) => {
    const at = f => { const q = from + way * f * TAU * 2.05, k = .066 - .031 * ss(f, .30, .72) + .0025 * noise(f * 9, cx * 40), x = Math.cos(q) * k; return V(cx + x, .0125 + .004 * noise(f * 7, cz * 50 + 3) + tilt * ss(x * Math.sign(-cx), -.02, .07) * .021, cz + Math.sin(q) * k); };
    const n = 104, pts = []; for (let i = 0; i <= 60; i++) pts.push(at(i / 60)); const curve = new T.CatmullRomCurve3(pts);
    for (let i = 0; i < n; i++) { const a = curve.getPointAt((i + .5) / n), t = curve.getTangentAt((i + .5) / n), side = V(0, 1, 0).cross(t).normalize(), q = i * 2.4 + rr(-.3, .3); bells.push({a, p: a.clone().addScaledVector(side, Math.cos(q) * reach).add(V(0, Math.sin(q) * reach * .8 + .003, 0)), spin: R() * TAU, k: rr(.93, 1.05), tone: rr(.78, 1.08)}); }
    return pts;
  };
  const one = coil(-.066, -.006, 1.9, 1, 0), two = coil(.068, .010, 1.2, -1, 1);
  /* Let the bells settle against each other, the cord and the rock */
  const d = V(0, 0, 0); for (let n = 0; n < 130; n++) { if (!(n % 6)) await rest();
    for (let i = 0; i < bells.length; i++) { const A = bells[i]; for (let j = i + 1; j < bells.length; j++) { const B = bells[j], m = (A.k + B.k) * r * .985; d.subVectors(A.p, B.p); const l = d.lengthSq(); if (l < m * m && l > 1e-12) { const e = Math.sqrt(l); d.multiplyScalar((m - e) / e * .5); A.p.add(d); B.p.sub(d); } } }
    for (const b of bells) { b.p.y -= .0004; d.subVectors(b.p, b.a); const l = d.length() || 1; b.p.addScaledVector(d, Math.min(0, reach * b.k * 1.12 - l) / l * .6); b.p.y = Math.max(r * b.k + .0002, Math.min(b.p.y, b.a.y + .0125)); } }
  /* A bell: beaten brass, a seam round the middle, and a cross cut in the end so it can sing */
  const cut = (u, v) => { const th = (1 - v) * Math.PI, below = Math.PI - th, ring = Math.sin(th), a = Math.abs((u * 4 + .5) % 1 - .5) / 4 * TAU * ring, slit = below < 1.05 ? 1 - ss(a, .050, .085) : 0, eye = 1 - ss(Math.hypot(a, below - 1.05), .13, .18); return Math.max(slit, eye); };
  const skinT = await paint(256, 256, (u, v) => { const c = cut(u, v), n = 1 + rough(u * 8, v * 6, 3, 4) * .5, old = ss(rough(u * 5 + 3, v * 5, 9, 4), .05, .42) * .5 + .45 * Math.exp(-Math.abs(v - .5) * 60); return [[214, 96], [150, 66], [70, 32]].map(([p, q]) => (p * n + (q - p * n) * old) * (1 - c) + 7 * c); });
  const metal = await paint(256, 256, (u, v) => { const c = cut(u, v); return [0, (74 + rough(u * 14, v * 12, 5, 4) * 90) * (1 - c) + 250 * c, 255 * (1 - c)]; }, {data: true}), dents = await paint(256, 256, (u, v) => grey(150 + rough(u * 12, v * 9, 8, 3) * 44 - 130 * cut(u, v)), {data: true});
  const bell = new T.MeshStandardMaterial({map: skinT, roughnessMap: metal, metalnessMap: metal, metalness: 1, roughness: 1, bumpMap: dents, bumpScale: .9, envMapIntensity: 1.5});
  const ball = new T.SphereGeometry(r, phone ? 22 : 34, phone ? 16 : 26); { const a = ball.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) / r, k = 1 + .045 * Math.exp(-Math.pow(y / .07, 2)); a.setXYZ(i, a.getX(i) * k, a.getY(i) * .95, a.getZ(i) * k); } ball.computeVertexNormals(); }
  const loop = new T.TorusGeometry(.0024, .0007, phone ? 5 : 8, phone ? 10 : 16).translate(0, r * .95 + .0017, 0), many = (geo, m) => { const o = new T.InstancedMesh(geo, m, bells.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; }, balls = many(ball, bell), loops = many(loop, brass), up = V(0, 1, 0), M = new T.Matrix4(), Q = new T.Quaternion(), S = V(1, 1, 1), tint = new T.Color();
  bells.forEach((b, i) => { Q.setFromUnitVectors(up, d.subVectors(b.a, b.p).normalize()).multiply(new T.Quaternion().setFromAxisAngle(up, b.spin)); M.compose(b.p, Q, S.setScalar(b.k)); balls.setMatrixAt(i, M); loops.setMatrixAt(i, M); balls.setColorAt(i, tint.setRGB(b.tone, b.tone * rr(.95, 1), b.tone * rr(.85, 1))); });
  /* The cord, twisted from three strands, with loose ends to tie it on */
  const twist = await paint(64, 64, (u, v) => { const k = Math.abs(((u + v) * 3) % 1 - .5) * 2; return [52 + 52 * k, 5 + 8 * k, 13 + 14 * k]; }, {tile: true}), twistB = await paint(64, 64, (u, v) => grey(60 + 190 * Math.abs(((u + v) * 3) % 1 - .5) * 2), {tile: true, data: true});
  const string = (pts, thick = .0021) => { const c = new T.CatmullRomCurve3(pts), L = c.getLength(), a = twist.clone(), b = twistB.clone(); for (const t of [a, b]) { t.repeat.set(1, L / .016); t.needsUpdate = true; } mesh(new T.TubeGeometry(c, Math.round(L / .0022), thick, 10), new T.MeshStandardMaterial({map: a, bumpMap: b, bumpScale: 1.4, roughness: .88, envMapIntensity: .5}), g); };
  const thread = new T.MeshStandardMaterial({color: 0x4d0b16, roughness: .9}), end = (p, q) => { const o = mesh(new T.SphereGeometry(.0042, 16, 12), thread, g); o.position.copy(p); o.scale.set(1, .85, 1.15);
    for (let i = 0; i < 26; i++) { const a = q + rr(-.34, .34), l = rr(.017, .025), h = rr(0, .0035); mesh(new T.TubeGeometry(new T.CatmullRomCurve3([p.clone(), V(p.x + Math.cos(a) * l * .5, Math.max(.0012, p.y * .8 + h), p.z + Math.sin(a) * l * .5), V(p.x + Math.cos(a + rr(-.1, .1)) * l, .0008 + h * .4, p.z + Math.sin(a) * l)]), 8, .00042, 5), thread, g); } };
  const tail = (from, way, len) => { const pts = []; for (let i = 1; i <= 7; i++) { const f = i / 7; pts.push(V(from.x + Math.cos(way) * len * f + Math.sin(f * 5 + way) * .008, from.y + (.0026 - from.y) * ss(f, 0, .35), from.z + Math.sin(way) * len * f + Math.cos(f * 6 + way) * .006)); } return pts; };
  for (const [pts, way, len, over, len2] of [[one, 2.35, .050, 2.0, .098], [two, .62, .050, 1.2, .092]]) {
    const a = tail(pts[0], way, len), last = pts.at(-1), out = []; string([...a.slice().reverse(), ...pts]); const e = a.at(-1), e0 = a.at(-2); end(e, Math.atan2(e.z - e0.z, e.x - e0.x));
    for (let i = 1; i <= 10; i++) { const f = i / 10; out.push(V(last.x + Math.cos(over) * len2 * f + Math.sin(f * 4) * .008, .003 + .034 * Math.pow(Math.sin(Math.min(1, f * 1.12) * Math.PI), .7) + (last.y - .003) * (1 - f), last.z + Math.sin(over) * len2 * f)); }
    string([last, ...out]); const p = out.at(-1), p0 = out.at(-2); end(p, Math.atan2(p.z - p0.z, p.x - p0.x)); }
  return {g, w: .325, h: .19, up: .012, pitch: .66, turn: s * .10};
}

/* ---------- The list, in a wire-bound notebook: open at two pages on a wide screen, one page on a tall one ---------- */
async function list() {
  await document.fonts?.load('500 40px Caveat').catch(() => {});
  const g = new T.Group(), edge = await paint(16, 256, (u, v, x, y) => { const l = hash(2, y, 5); return [222 - l * 62, 212 - l * 62, 192 - l * 58]; }), sides = new T.MeshStandardMaterial({map: edge, roughness: .95});
  const board = new T.MeshStandardMaterial({color: 0x17392f, roughness: .85, bumpMap: weaveB, bumpScale: .8, envMapIntensity: .6}), wire = new T.MeshStandardMaterial({color: 0xc9a468, metalness: 1, roughness: .32, envMapIntensity: 1.4});
  const paperT = await paint(400, 520, (u, v) => { const n = rough(u * 5, v * 7, 21, 5), f = 1 + n * .05; return [224 * f, 215 * f, 196 * f]; });
  const PW = .112, make = tall => {
    const L = layout(wishes, tall), home = new T.Group(), PH = PW * L.H / L.W, TH = .0065, gap = tall ? 0 : .0055, leaves = [], both = [];
    L.pages.forEach((_, n) => {
      const x0 = tall ? -PW / 2 : n ? gap / 2 : -gap / 2 - PW, z0 = -PH / 2, y = TH + .0022, mid = x0 + PW / 2;
      const cover = mesh(new T.BoxGeometry(PW + .006, .0020, PH + .008), board, home); cover.position.set(mid + (tall ? 0 : n ? .003 : -.003), .0010, 0);
      const block = mesh(new T.BoxGeometry(PW - .0006, TH, PH - .0006), sides, home); block.position.set(mid, .0020 + TH / 2, 0);
      const maps = [false, true].map(inked => { const t = new T.CanvasTexture(written(L, n, phone ? .7 : 1, paperT.image, inked)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; });
      const m = new T.MeshStandardMaterial({map: maps[1], roughness: .94, envMapIntensity: .55}), top = mesh(new T.PlaneGeometry(PW, PH).rotateX(-Math.PI / 2), m, home); top.position.set(mid, y, 0); both.push({m, maps});
      leaves.push([V(x0, y, z0), V(x0 + PW, y, z0), V(x0 + PW, y, z0 + PH), V(x0, y, z0 + PH)]);
    });
    /* the wire: one loop through each hole */
    const loop = new T.TorusGeometry(tall ? .0052 : .0070, .00062, 8, 28), rings = new T.InstancedMesh(loop, wire, 17), M = new T.Matrix4(); rings.castShadow = true; rings.frustumCulled = false; home.add(rings);
    for (let i = 0; i < 17; i++) { const f = (i + .5) / 17 - .5; if (tall) M.makeRotationY(Math.PI / 2).setPosition(f * PW, TH * .72, -PH / 2 - .0004); else M.makeTranslation(0, TH * .72, f * PH); rings.setMatrixAt(i, M); }
    const p = pencil(home, tall ? .012 : gap / 2 + PW / 2 + .030, PH * .43, tall ? -1.44 : -1.36); p.scale.setScalar(tall ? .66 : .8); p.position.y = TH + .0054;
    g.add(home); return {home, leaves, L, both, w: tall ? PW + .012 : PW * 2 + .022, h: PH + .012};
  };
  const made = {}, book = {now: null, ink(on) { for (const {m, maps} of book.now.both) m.map = maps[on ? 1 : 0]; }}, o = {g, w: 0, h: 0, up: .008, pitch: 1.2, turn: 0, book, fit(tall) { const b = made[tall] ||= make(tall); for (const k in made) made[k].home.visible = made[k] === b; book.now = b; o.w = b.w; o.h = b.h; }};
  o.fit(innerWidth < innerHeight); return o;
}

/* ---------- The objects, and where they go ---------- */
const MAKE = {tumbler, ghungroo, passport, list}, items = [];
for (const {j, kinds} of things) for (const [n, kind] of kinds.entries()) { const o = await MAKE[kind](); Object.assign(o, {j, n, kind, k: 1, face: 0, at: V(0, 0, 0)}); set.add(o.g); o.g.visible = false; items.push(o); await rest(); }
let still = ''; const shots = new Map(), MOUTH = V(0, 0, 0); let fov = 26;
/* Frame each stop. The page says where on the screen each thing belongs (spots), and the thing is set down on the rock right there,
   at the size that fits. Two things on a screen share one camera. */
function arrange(aspect) {
  const L = lampAt(), tall = aspect < 1, x = L.x + s * .10, z = L.z + .66; fov = tall ? 34 : 26; set.position.set(x, ground(x, z) + .19, z); set.updateMatrixWorld(true);
  pack.position.set(tall ? -s * .16 : 0, -.002, tall ? -.40 : -.30); pack.rotation.set(-.05, s * .30, 0); MOUTH.copy(pack.position).add(V(0, H * .66, 0));
  key.position.copy(L).sub(set.position).add(V(0, -.02, 0)); key.target.position.set(0, .03, .10); near.position.set(s * .10, .50, .95); moon.position.set(s * 1.5, 2, 2.4); moon.target.position.set(0, 0, .12);
  const tan = Math.tan(fov * Math.PI / 360);
  items.forEach(o => o.fit?.(tall));
  for (const {j} of things) {
    const here = items.filter(o => o.j === j), rects = here.map(o => spots(o.kind)), pitch = here.reduce((a, o) => a + (o.pitch || .37), 0) / here.length;
    /* how far away each would have to be to fill its place at its own size, and the camera in between */
    const far = here.map((o, i) => Math.max(o.w / (2 * tan * aspect * rects[i].w), o.h / (2 * tan * rects[i].h))), d = Math.exp(far.reduce((a, v) => a + Math.log(v), 0) / far.length);
    const dir = V(0, -Math.sin(pitch), -Math.cos(pitch)), up = V(0, Math.cos(pitch), -Math.sin(pitch)), aimY = rects.reduce((a, r) => a + r.y, 0) / rects.length;
    /* look at the middle of the rock, placed as high on the screen as the things are */
    const C = V(0, .03, .12), eye = C.clone().addScaledVector(dir, -d).addScaledVector(up, -(1 - 2 * aimY) * d * tan);
    here.forEach((o, i) => {
      const r = rects[i], ray = dir.clone().addScaledVector(V(1, 0, 0), (r.x * 2 - 1) * tan * aspect).addScaledVector(up, (1 - 2 * r.y) * tan), hit = k => eye.clone().addScaledVector(ray, (eye.y - (o.up ?? o.h * .5) * k) / -ray.y);
      let k = 1; for (let n = 0; n < 6; n++) { const depth = hit(k).sub(eye).dot(dir); k = Math.min(1.9, Math.max(.45, depth / far[i])); }
      o.k = k; o.at.copy(hit(k)).setY(.0008); o.face = Math.atan2(eye.x - o.at.x, eye.z - o.at.z);
    });
    shots.set(j, {eye: eye.clone().add(set.position), aim: eye.clone().addScaledVector(dir, d).add(set.position)});
  }
  still = '';
}
const path = V(0, 0, 0), bez = (a, b, c, d, t, out) => { const u = 1 - t; return out.set(0, 0, 0).addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t); };
/* A breath of warm light around what has just come out */
const glowM = new T.SpriteMaterial({map: await paint(128, 128, (u, v) => { const d = Math.hypot(u - .5, v - .5) * 2, k = Math.max(0, Math.exp(-d * d * 4.5) - .012); return [255 * k, 186 * k, 112 * k]; }), blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false}), halos = [0, 1].map(() => { const h = new T.Sprite(glowM); h.renderOrder = 4; set.add(h); return h; });

function frame(q, t, lamp, light) {
  const start = things[0].j; let moved = openLid(ss(q, start - .70, start - .46));
  /* Each comes out of the bag, one just after the other, and goes back in as we move on */
  const lit = o => ss(q, o.j - .25, o.j) * (1 - ss(q, o.j + .06, o.j + .35));
  for (const o of items) { const late = o.n * .07, a = ss(q, o.j - .54 + late, o.j - .09 + late) * (1 - ss(q, o.j + .02 + late, o.j + .46 + late)); o.g.visible = a > .001; if (!o.g.visible) { o.live?.(t, 0); continue; }
    const m = 1 - a; bez(MOUTH, V(MOUTH.x, H * 1.75, MOUTH.z + .05), V(o.at.x, .34, o.at.z - .06), o.at, a, o.g.position); o.g.rotation.y = o.face + o.turn - m * 1.6 * s; o.g.rotation.z = .16 * Math.sin(a * Math.PI) * s; o.g.scale.setScalar(o.k * (.5 + .5 * ss(a, 0, .35))); if (o.live?.(t, ss(q, o.j - .16, o.j) * (1 - ss(q, o.j, o.j + .16))) === true) moved = true; }
  const glow = Math.max(0, ...items.map(lit));
  key.intensity = 12 * lamp * (1 + .35 * glow); near.intensity = .26 + .40 * glow; const day = ss(light, .25, 1); moon.intensity = .5 * (1 - day) + 1.6 * day; moon.color.setHex(day > .3 ? 0xffb987 : 0x9fc4ea); sky.intensity = .35 + .9 * light; scene.environmentIntensity = .75 + .5 * light;
  { const on = items.filter(o => o.j === Math.round(q)); halos.forEach((h, i) => { const o = on[i]; h.visible = !!o && glow > .01; if (!o) return; h.position.copy(o.g.position).y += (o.up ?? o.h * .5) * o.k; h.scale.setScalar(Math.max(.40, o.w * o.k * 2)); }); glowM.opacity = glow * (.11 + .02 * Math.sin(t * .8)); }
  const now = q.toFixed(3); if (now !== still || moved) { still = now; key.shadow.needsUpdate = true; } key.shadow.autoUpdate = false;      // shadows are only redrawn when something moves
}
/* Like a photograph: with the camera close, the hills go soft, then the backpack a little, and the object stays sharp.
   The picture so far is copied, blurred and laid back down, and then the sharp things are drawn on top. */
const packMs = new Set(); pack.traverse(o => o.isMesh && packMs.add(o.material));
const copyT = new T.FramebufferTexture(1, 1); copyT.generateMipmaps = true; copyT.minFilter = T.LinearMipmapLinearFilter; copyT.magFilter = T.LinearFilter;
const flatCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), lensS = new T.Scene(), lensM = new T.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, uniforms: {map: {value: copyT}, a: {value: 0}, r: {value: 0}, dim: {value: 1}, asp: {value: 1}, lod: {value: 0}},
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'uniform sampler2D map;uniform float a,r,dim,asp,lod;varying vec2 u;void main(){vec3 c=vec3(0.);float n=0.;for(int i=0;i<14;i++){float k=float(i)+.5,d=sqrt(k/14.)*r,q=k*2.39996;vec3 s=textureLod(map,u+vec2(cos(q)/asp,sin(q))*d,lod).rgb;float w=1.+2.*dot(s,s);c+=s*w;n+=w;}gl_FragColor=vec4(c/n*dim,a);}'});
{ const m = new T.Mesh(new T.PlaneGeometry(2, 2), lensM); m.frustumCulled = false; lensS.add(m); }
const dims = new T.Vector2();
function soften(a, rad, dim) { gl.getDrawingBufferSize(dims); if (copyT.image.width !== dims.x || copyT.image.height !== dims.y) { copyT.dispose(); copyT.image.width = dims.x; copyT.image.height = dims.y; copyT.needsUpdate = true; }
  gl.copyFramebufferToTexture(copyT); const c = gl.getContext(); gl.state.bindTexture(c.TEXTURE_2D, gl.properties.get(copyT).__webglTexture); c.generateMipmap(c.TEXTURE_2D); gl.state.unbindTexture(); const u = lensM.uniforms; u.a.value = a; u.r.value = rad; u.dim.value = dim; u.asp.value = dims.x / dims.y; u.lod.value = Math.max(0, Math.log2(rad * dims.y / 5)); gl.render(lensS, flatCam); }
function draw(cam, close) {
  const b = ss(close, .35, 1), only = o => { items.forEach(i => i.g.userData.on = i.g.visible); if (o) items.forEach(i => i.g.visible = false); }; gl.autoClear = false;
  if (b > .01) {
    if (!phone) soften(b, .020 * b + .001, 1 - .30 * b);
    const need = key.shadow.needsUpdate; key.shadow.needsUpdate = false; only(true); rock.material = plainM; gl.render(scene, cam); rock.material = stoneM; items.forEach(i => i.g.visible = i.g.userData.on); key.shadow.needsUpdate = need;
    soften(b, (phone ? .011 : .0065) * b + .0008, 1); packMs.forEach(m => m.colorWrite = false);
  }
  gl.render(scene, cam); packMs.forEach(m => m.colorWrite = true);
  gl.autoClear = true;
}
openLid(0);
const mouth = V(0, 0, 0);
return {draw, scene, arrange, frame, shot: j => shots.get(j), lens: () => fov, items, mouth: () => mouth.copy(MOUTH).add(set.position), rest};
}

