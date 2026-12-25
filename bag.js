/* The backpack at the summit and the things that come out of it: a small still life, lit by the lantern beside it.
   It is drawn on top of the forest with its own lights, so its shadows cost the rest of the walk nothing.
   Everything is life-size, in metres. */
export async function makeBag(T, gl, {things, inward: s, lampAt, ground, phone, drawings, wishes}) {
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
const key = new T.SpotLight(0xffae62, 0, 5, .29, 1, 1.8); key.castShadow = true; key.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048); key.shadow.camera.near = .25; key.shadow.camera.far = 3; key.shadow.radius = phone ? 3 : 5; key.shadow.bias = -.0006; key.shadow.normalBias = .004; set.add(key, key.target);
const moon = new T.DirectionalLight(0x9fc4ea, .5), near = new T.PointLight(0xffc48a, 0, 1.6, 2), sky = new T.HemisphereLight(0x7f9fc4, 0x2a1c12, .35); set.add(moon, moon.target, near, sky);
{ const room = new T.Scene(), box = (x, y, z, w, h, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  room.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({side: T.BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){gl_FragColor=vec4(mix(vec3(.05,.035,.025),mix(vec3(.09,.14,.21),vec3(.02,.035,.07),smoothstep(0.,.7,d.y)),smoothstep(-.1,.12,d.y)),1.);}'})));
  box(-s * 1.6, 5, -3, 1.5, 2.2, 0xffa552, 16); box(s * 5, 4, 5, 3, 5, 0x9fc4ea, .9); box(-s * 6, 2.5, 4, 1.2, 5, 0xffc48a, .8);
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .02, .1, 50).texture; pm.dispose(); }

/* ---------- The rock ---------- */
/* Its grain is worked out from where each point is, so it never stretches or blurs up close */
const grain = (() => { const n = 64, d = new Uint8Array(n * n * n); let k = 1977; for (let i = 0; i < d.length; i++) { k = (k + 0x6D2B79F5) | 0; let q = Math.imul(k ^ k >>> 15, 1 | k); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; d[i] = (q ^ q >>> 14) >>> 24; }
  const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t; })();
const plainM = new T.MeshStandardMaterial({color: 0x4a4d53, roughness: .95, envMapIntensity: .5});      // the same rock, for when it's about to be blurred anyway
const stoneM = new T.MeshStandardMaterial({color: 0xffffff, roughness: .93, envMapIntensity: .5});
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
const rock = mesh(await (async () => { const g = new T.IcosahedronGeometry(1, phone ? 28 : 44), a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) { if (!(i & 255)) await rest(); let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const k = 1 + .16 * rough(x * 1.5 + 4, y * 1.5, z * 1.5, 3) + .05 * rough(x * 6, y * 6, z * 6, 3); const under = 1 + .22 * Math.min(1, Math.max(0, -y * 1.6)); x *= .74 * k * under; z *= .52 * k * under; y *= .5 * k;
    const lid = (.012 * rough(x * 5, 2, z * 5, 3) + .004 * rough(x * 22, 5, z * 22, 3)) * (.04 + .96 * ss(Math.hypot(x - s * .12, z - .20), .15, .30)); if (y > 0) y = lid - .16 * Math.pow(Math.max(0, Math.hypot(x / .74, z / .52) - .66) / .4, 2) ; else y = y * 1.5 - .16 + lid; a.setXYZ(i, x, y, z); u.setXY(i, x * 1.1 + .5 + y * .4, z * 1.1 + .5 - y * .7); }
  g.computeVertexNormals(); return g; })(), stoneM);
/* smooth the rock's facets: vertices that share a place share a normal */
{ const g = rock.geometry, a = g.attributes.position, n = g.attributes.normal, m = new Map(); for (let i = 0; i < a.count; i++) { const k = `${a.getX(i).toFixed(4)},${a.getY(i).toFixed(4)},${a.getZ(i).toFixed(4)}`, o = m.get(k) || [0, 0, 0]; o[0] += n.getX(i); o[1] += n.getY(i); o[2] += n.getZ(i); m.set(k, o); } for (let i = 0; i < a.count; i++) { const o = m.get(`${a.getX(i).toFixed(4)},${a.getY(i).toFixed(4)},${a.getZ(i).toFixed(4)}`), l = Math.hypot(...o) || 1; n.setXYZ(i, o[0] / l, o[1] / l, o[2] / l); } }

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

/* ---------- The coffee cup: hand-thrown stoneware, dipped in pale glaze, bare clay at the foot ---------- */
async function cup() {
  const g = new T.Group(), w = 1024, h = 512, H = .076;
  const edge = u => .235 + .022 * Math.sin(u * TAU * 2 + 1) + .012 * Math.sin(u * TAU * 5) + .012 * noise(Math.cos(u * TAU) * 3, Math.sin(u * TAU) * 3);      // where the glaze stopped
  const specks = Array.from({length: 520}, () => [R(), R(), Math.pow(R(), 5) * .0042 + .0007, rr(.35, .9)]), grid = new Map(); for (const p of specks) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = ((Math.floor(p[0] * 40) + i + 40) % 40) + ',' + (Math.floor(p[1] * 20) + j); (grid.get(k) || grid.set(k, []).get(k)).push(p); }
  const fleck = (u, v) => { let m = 0; for (const [a, b, r, k] of grid.get(Math.floor(u * 40) + ',' + Math.floor(v * 20)) || []) { let d = Math.abs(u - a); d = Math.min(d, 1 - d) * 2.2; m = Math.max(m, k * (1 - ss(Math.hypot(d, v - b), r * .5, r))); } return m; };
  /* Height up the outside is v from 0 to .5, then down the inside from .5 to 1 */
  const glazed = (u, v) => v > .5 ? 1 : ss(v * 2, edge(u) - .006, edge(u) + .004);
  const ring = (u, x, y) => [Math.cos(u * TAU) * x, Math.sin(u * TAU) * x, y];
  const skinT = await paint(w, h, (u, v) => { const k = glazed(u, v), [a, b, c] = ring(u, 2.4, v * 9), n = rough(a, b, c, 4), pool = v < .5 ? Math.exp(-Math.pow((v * 2 - edge(u) - .02) / .035, 2)) : 0, lip = ss(1 - Math.abs(v - .5) * 34, 0, 1), f = fleck(u, v) * (.55 + .45 * k);
    const glaze = [226 + n * 20 - 34 * pool - 46 * lip, 214 + n * 20 - 44 * pool - 66 * lip, 190 + n * 22 - 54 * pool - 82 * lip], clay = [150 + n * 46, 100 + n * 36, 68 + n * 28]; return [0, 1, 2].map(i => (clay[i] + (glaze[i] - clay[i]) * k) * (1 - f * .72) + [58, 38, 24][i] * f * .72); });
  const shine = await paint(w, h, (u, v) => { const k = glazed(u, v), [a, b, c] = ring(u, 5, v * 16); return [0, 226 - k * 176 + rough(a, b, c, 3) * 26, 0]; }, {data: true});
  const relief = await paint(w, h, (u, v) => { const k = glazed(u, v), [a, b, c] = ring(u, 7, v * 40), grit = rough(a * 6, b * 6, c * 3, 3); return grey(110 + 46 * k + grit * (1 - k) * 90 + 10 * Math.sin(v * 150 + 2 * noise(a * .3, b * .3)) + rough(a * .4, b * .4, c * .3, 2) * 16 * k - fleck(u, v) * 14); }, {data: true});
  const clay = new T.MeshPhysicalMaterial({map: skinT, roughnessMap: shine, roughness: 1, bumpMap: relief, bumpScale: .9, envMapIntensity: 1.1});
  const outer = [[0, .0022], [.021, .0022], [.0235, .0006], [.0258, .0012], [.0272, .0045], [.0300, .0085], [.0352, .0165], [.0386, .0270], [.0402, .0390], [.0404, .0520], [.0401, .0640], [.0405, .0725], [.0402, .0752], [.0390, .0762], [.0377, .0752], [.0370, .0720], [.0368, .0600], [.0367, .0400], [.0340, .0220], [.0260, .0110], [0, .0085]];
  const curve = new T.SplineCurve(outer.map(p => new T.Vector2(...p))), n = 110, pts = curve.getPoints(n), top = pts.reduce((m, p, i) => p.y > pts[m].y ? i : m, 0);
  const wall = (u, i) => { const p = pts[i], q = u * TAU, wob = 1 + .006 * Math.sin(q * 2 + .6) + .003 * Math.sin(q * 3 + p.y * 40) + (i < top ? .0035 * Math.sin(p.y * 1150 + .5 * Math.sin(q)) * ss(p.y, .012, .02) : 0); return V(Math.cos(q) * p.x * wob, p.y + .0004 * Math.sin(q * 2), -Math.sin(q) * p.x * wob); };
  const body = skin(140, n, (u, v) => wall(u, Math.round(v * n)), true); { const uv = body.attributes.uv; for (let i = 0; i < uv.count; i++) { const k = Math.round(uv.getY(i) * n), y = pts[k].y / H; uv.setY(i, k <= top ? .5 * Math.min(1, y) : 1 - .5 * Math.min(1, y)); } } body.computeVertexNormals(); weld(body, 140, n);
  mesh(body, clay, g);
  /* The handle: pulled, not moulded, so it is thicker where it joins */
  const hc = new T.CatmullRomCurve3([V(.0375, .0625, 0), V(.0470, .0660, 0), V(.0590, .0640, 0), V(.0655, .0530, 0), V(.0630, .0390, 0), V(.0530, .0280, 0), V(.0445, .0232, 0), V(.0365, .0215, 0)]);
  const handle = sweep(hc, 70, v => { const j = Math.pow(Math.abs(v - .5) * 2, 7); return [.0062 + .0042 * j + .0008 * Math.sin(v * 3), .0036 + .0040 * j]; }, V(0, 0, 1), 28); { const uv = handle.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, .1 + uv.getY(i) * .12, .33 + uv.getX(i) * .05); }
  mesh(handle, clay, g);
  /* Coffee: nearly black, with a thin gold-brown ring where it meets the cup, and a few last bubbles */
  const bubbles = Array.from({length: 46}, () => { const q = rr(-.6, 2.6), d = 1 - Math.pow(R(), 2.2) * .3; return [Math.cos(q) * d * .95, Math.sin(q) * d * .95, rr(.008, .026)]; });
  const brewT = await paint(512, 512, (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, d = Math.hypot(x, y), swirl = rough(x * 2.2 + Math.cos(d * 6) * .5, y * 2.2 + Math.sin(d * 6) * .5, 4, 4), foam = Math.min(1, ss(d + swirl * .12, .78, .95) + .35 * ss(swirl, .16, .42)); let b = 0; for (const [p, q, r] of bubbles) { const e = Math.hypot(x - p, y - q) / r; if (e < 1) b = Math.max(b, .35 + .65 * ss(e, .55, .95)); } const k = Math.max(foam * .85, b); return [40 + 138 * k, 26 + 98 * k, 17 + 52 * k]; });
  const brew = mesh(new T.CircleGeometry(.0369, 72).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({map: brewT, roughness: .16, envMapIntensity: .55}), g); brew.position.y = .0655; brew.castShadow = false;
  /* Saucer */
  const sp = new T.SplineCurve([[0, .0050], [.026, .0050], [.034, .0056], [.052, .0098], [.0655, .0150], [.0678, .0150], [.0672, .0126], [.053, .0068], [.038, .0022], [.034, 0], [.031, .0012], [0, .0014]].map(p => new T.Vector2(...p))).getPoints(70);
  const plate = skin(120, 70, (u, v) => { const p = sp[70 - Math.round(v * 70)], q = u * TAU, k = 1 + .007 * Math.sin(q * 2 + 2) + .004 * Math.sin(q * 3); return V(Math.cos(q) * p.x * k, p.y + .0006 * Math.sin(q * 2) * p.x / .06, -Math.sin(q) * p.x * k); }, true); { const uv = plate.attributes.uv; for (let i = 0; i < uv.count; i++) { const v = 1 - uv.getY(i); uv.setY(i, v < .52 ? .97 - v * .85 : .5 - (v - .52) * .75); } } weld(plate, 120, 70); mesh(plate, clay, g);
  g.children.forEach(m => { if (m !== g.children.at(-1)) m.position.y += .0048; });
  /* Steam, lit by the lantern behind it */
  const steam = new T.Mesh(new T.PlaneGeometry(.11, .20, 1, 1).translate(0, .10, 0), new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: {value: 0}, a: {value: 0}},
    vertexShader: 'varying vec2 u;void main(){u=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*vec2(1.,1.);gl_Position=projectionMatrix*c;}',
    fragmentShader: `varying vec2 u;uniform float t,a;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float y=u.y,x=(u.x-.5)*2.;x+=(n(vec2(y*2.2-t*.30,3.))-.5)*1.3*y+(n(vec2(y*5.-t*.55,9.))-.5)*.34*y;float w=.26+.40*y,s=0.;
      for(int i=0;i<3;i++){float k=float(i),c=(k-1.)*.20*(1.-y*.3)+(n(vec2(y*3.-t*.42+k*7.,k*3.))-.5)*.75*(.25+y);s+=exp(-pow((x-c)/(w*.42),2.))*(.45+.55*n(vec2(x*2.+k,y*4.-t*.6+k*5.)));}
      float e=smoothstep(0.,.10,y)*pow(1.-y,1.5);gl_FragColor=vec4(mix(vec3(1.,.82,.62),vec3(.72,.82,.95),y),s*e*a*.24);}`}));
  steam.position.y = .068; steam.renderOrder = 5; g.add(steam);
  return {g, w: .150, h: .098, turn: -.42, live(t, a) { steam.material.uniforms.t.value = t; steam.material.uniforms.a.value = a; steam.visible = a > .01; }};
}
/* Close the seam of a lathe-like skin after its texture coordinates were changed */
function weld(g, nu, nv) { const n = g.attributes.normal, v = V(0, 0, 0); for (let r = 0; r <= nv; r++) { const i = r * (nu + 1), j = i + nu; v.set(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize(); n.setXYZ(i, v.x, v.y, v.z); n.setXYZ(j, v.x, v.y, v.z); } n.needsUpdate = true; }

/* ---------- The sketchbook: open, with a pencil beside it. The pages carry her own drawings; with more than two, the page turns by itself. ---------- */
const PW = .148, PH = .210;                             // one page, A5
const sheetOf = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
const load = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
function pencil(home, x, z, turn) {
  const g = new T.Group(), L = .135, r = .0036, coat = new T.MeshPhysicalMaterial({color: 0x1d3557, roughness: .38, clearcoat: .5, flatShading: true}), wood = new T.MeshStandardMaterial({color: 0xc79a63, roughness: .8}), lead = new T.MeshStandardMaterial({color: 0x26262a, roughness: .45, metalness: .3});
  const part = (geo, m, y) => { const o = mesh(geo, m, g); o.position.y = y; return o; };
  part(new T.CylinderGeometry(r, r, L, 6), coat, 0); part(new T.CylinderGeometry(r * .98, .0010, .017, 24), wood, -L / 2 - .0085); part(new T.CylinderGeometry(.0011, .0003, .0042, 12), lead, -L / 2 - .0186);
  part(new T.CylinderGeometry(r * 1.02, r * 1.02, .0012, 24), brass, L / 2 - .012); part(new T.CylinderGeometry(r * .9, r * .98, .0016, 24), wood, L / 2 + .0008);
  g.rotation.set(Math.PI / 2, 0, turn, 'YXZ'); g.rotation.set(Math.PI / 2, 0, turn); g.position.set(x, r + .001, z); home.add(g); return g;
}
async function sketchbook() {
  const g = new T.Group(), n = Math.max(2, drawings.length + drawings.length % 2), k = phone ? .6 : 1, w = Math.round(760 * k), h = Math.round(w * PH / PW);
  const paperB = await paint(256, 256, (u, v) => grey(128 + rough(u * 46, v * 46, 3, 3) * 90), {tile: true, data: true}); paperB.repeat.set(2, 3);
  const pages = [];
  for (let i = 0; i < n; i++) { const d = drawings[i], im = d?.src ? await load(d.src) : null; pages.push(sheetOf(w, h, (c) => {
    c.fillStyle = '#d3c9b2'; c.fillRect(0, 0, w, h); for (let q = 0; q < 900; q++) { c.fillStyle = `rgba(120,96,60,${rr(.01, .06)})`; c.fillRect(R() * w, R() * h, rr(1, 6), 1); }
    const a = c.createLinearGradient(i % 2 ? 0 : w, 0, i % 2 ? w * .16 : w * .84, 0); a.addColorStop(0, 'rgba(70,48,24,.42)'); a.addColorStop(1, 'rgba(70,48,24,0)'); c.fillStyle = a; c.fillRect(0, 0, w, h);
    if (!d) return; const m = w * .1, aw = w - 2 * m, ah = h * .80 - m;
    if (im) { const f = Math.min(aw / im.width, ah / im.height); c.globalCompositeOperation = 'multiply'; c.drawImage(im, (w - im.width * f) / 2, m + (ah - im.height * f) / 2, im.width * f, im.height * f); c.globalCompositeOperation = 'source-over'; }
    else { c.strokeStyle = 'rgba(60,62,72,.6)'; c.lineWidth = 3 * k; c.setLineDash([14 * k, 11 * k]); c.strokeRect(m, m, aw, ah); c.fillStyle = '#2b2f40'; c.textAlign = 'center'; c.font = `500 ${58 * k}px Caveat,cursive`; c.fillText(d.src ? 'Drawing missing:' : 'Your drawing', w / 2, m + ah * .48); c.fillText(d.src ? d.src.replace('photos/', '') : 'goes here', w / 2, m + ah * .48 + 64 * k); }
    c.fillStyle = '#1d2030'; c.textAlign = 'center'; c.font = `500 ${70 * k}px Caveat,cursive`; c.save(); c.translate(w / 2, h * .915); c.rotate(rr(-.03, .02)); c.fillText(`Attempt ${i + 1}`, 0, 0); c.restore(); })); await rest(); }
  const sheet = map => new T.MeshStandardMaterial({map, bumpMap: paperB, bumpScale: .5, roughness: .93, envMapIntensity: .55, side: T.DoubleSide});
  const top = x => { const q = Math.min(1, x / PW); return .0125 * Math.pow(Math.sin(Math.min(1, q * 1.75) * Math.PI / 2), .8) - .0040 * q * q + .0022; };         // pages dive into the middle
  const page = side => mesh(skin(40, 12, (u, v) => { const q = side < 0 ? 1 - u : u, x = q * PW; return V(side * x, top(x) + .0010 * Math.pow(v * 2 - 1, 4) * q, (.5 - v) * PH); }), sheet(pages[side < 0 ? 0 : 1]), g);
  const leftP = page(-1), rightP = page(1);
  /* the thickness of all the other pages */
  const edgeT = await paint(64, 256, (u, v, x, y) => { const l = hash(3, y, 1); return [214 - l * 58, 198 - l * 58, 168 - l * 56]; }), edge = new T.MeshStandardMaterial({map: edgeT, roughness: .95, side: T.DoubleSide});
  for (const a of [-1, 1]) { mesh(skin(4, 6, (u, v) => V(a * (PW + .0012 * (1 - v)), .0022 + v * (top(PW) - .0022), (.5 - u) * PH)), edge, g); for (const e of [-1, 1]) mesh(skin(30, 6, (u, v) => V(a * u * PW, .0022 + v * (top(u * PW) - .0022), e * PH / 2)), edge, g); }
  const board = new T.MeshStandardMaterial({color: 0x16202f, bumpMap: weaveB, bumpScale: .8, roughness: .8});
  for (const a of [-1, 1]) { const sh = new T.Shape(), bw = PW + .005, bh = PH / 2 + .0045, c = .005; sh.moveTo(0, -bh); sh.lineTo(bw - c, -bh); sh.quadraticCurveTo(bw, -bh, bw, -bh + c); sh.lineTo(bw, bh - c); sh.quadraticCurveTo(bw, bh, bw - c, bh); sh.lineTo(0, bh); const o = mesh(new T.ExtrudeGeometry(sh, {depth: .0015, bevelSize: .0004, bevelThickness: .0004, bevelSegments: 3}).rotateX(-Math.PI / 2), board, g); if (a < 0) o.rotation.y = Math.PI; }
  pencil(g, PW + .024, .012, .16);
  /* The turning page */
  const leafG = new T.PlaneGeometry(1, 1, 40, 4), leafA = mesh(leafG, sheet(pages[1]), g), backG = new T.PlaneGeometry(1, 1, 40, 4), leafB = mesh(backG, sheet(pages[0]), g); leafA.material.side = T.FrontSide; leafB.material.side = T.FrontSide; leafA.visible = leafB.visible = false;
  function leaf(f) { const phi = f * Math.PI, bow = Math.sin(phi) * 1.15, m = 40, xs = [0], ys = [0]; for (let i = 0; i < m; i++) { const th = phi - bow * (.75 - i / m); xs.push(xs[i] + Math.cos(th) * PW / m); ys.push(ys[i] + Math.sin(th) * PW / m); } const lie = Math.pow(Math.cos(phi), 4);
    const at = i => { const x = xs[i], y = Math.max(0, ys[i]) * (1 - lie) + .003 * (1 - lie) + top(Math.abs(x)) * Math.max(lie, .35) + .0007; return [x, y]; };
    bend(leafG, (u, v) => { const [x, y] = at(Math.round(u * m)); return V(x, y, (.5 - v) * PH); }); bend(backG, (u, v) => { const [x, y] = at(Math.round((1 - u) * m)); return V(x, y, (.5 - v) * PH); }); }
  let since = null, spread = 0; const show = s => { spread = s; leftP.material.map = pages[s * 2]; rightP.material.map = pages[s * 2 + 1]; leafA.visible = leafB.visible = false; };
  return {g, w: .33, h: .23, up: .006, pitch: .92, fill: 1.36, turn: s * .29 + .05, pages, live(t, a) {
    if (a < .98 || n < 4) { if (since !== null) { since = null; } if (a < .01 && spread) { show(0); return true; } return false; }
    since ??= t; const HOLD = 5, TURN = 1.7, run = t - since, i = Math.floor(run / (HOLD + TURN)), f = (run - i * (HOLD + TURN) - HOLD) / TURN, end = n / 2 - 1;
    if (i >= end) { if (spread !== end || leafA.visible) { show(end); return true; } return false; }
    if (f <= 0) { if (spread !== i || leafA.visible) { show(i); return true; } return false; }
    if (!leafA.visible) { leafA.material.map = pages[i * 2 + 1]; leafB.material.map = pages[i * 2 + 2]; leftP.material.map = pages[i * 2]; rightP.material.map = pages[i * 2 + 3]; leafA.visible = leafB.visible = true; }
    leaf(ss(f, 0, 1)); return true; }};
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
  return {g, w: .115, h: .13, up: .006, pitch: .80, fill: 1.12, turn: s * .29 - s * .30};
}

/* ---------- The kitten heels: pointed pink slingbacks, one standing, one tipped over beside it ---------- */
async function heels() {
  const g = new T.Group(), HI = .054, L = .238, ENDZ = .170;
  const lay = z => HI * ss(z, .078, .205) + .007 * Math.pow(Math.max(0, 1 - z / .06), 2) + .0022;       // how high the sole sits, from toe (0) to heel
  const spline = new T.SplineCurve([[0, 0], [.012, .0095], [.035, .0220], [.062, .0340], [.090, .0390], [.118, .0350], [.150, .0268], [.180, .0250], [.205, .0262]].map(p => new T.Vector2(...p))), wide = spline.getPoints(200);
  const half = z => { if (z >= .205) return .0262 * Math.sqrt(Math.max(0, 1 - Math.pow((z - .205) / (L - .205), 2))); let i = 1; while (i < 200 && wide[i].x < z) i++; const a = wide[i - 1], b = wide[i]; return Math.max(0, a.y + (b.y - a.y) * Math.min(1, Math.max(0, (z - a.x) / (b.x - a.x || 1)))); };
  const lean = z => .006 * Math.sin(z / L * Math.PI);                                                 // a left and a right foot
  const grainT = await paint(256, 256, (u, v) => grey(128 + rough(u * 60, v * 60, 9, 3) * 80), {tile: true, data: true}); grainT.repeat.set(3, 2);
  const toneT = await paint(256, 256, (u, v) => { const n = 1 + rough(u * 6, v * 6, 13, 4) * .22; return [222 * n, 30 * n, 92 * n]; }, {tile: true});
  const pink = new T.MeshPhysicalMaterial({map: toneT, bumpMap: grainT, bumpScale: .35, roughness: .36, clearcoat: .35, clearcoatRoughness: .28, envMapIntensity: .9, side: T.DoubleSide}), nude = new T.MeshStandardMaterial({color: 0xc99a78, roughness: .62, bumpMap: grainT, bumpScale: .4, side: T.DoubleSide}), tan = new T.MeshStandardMaterial({color: 0x7a4f30, roughness: .6}), tip = new T.MeshStandardMaterial({color: 0x1b1412, roughness: .7});
  function shoe(foot) {
    const o = new T.Group(), side = (x, z) => foot * (x + lean(z));
    const O = a => { const b = Math.abs(a), z = ENDZ * Math.pow(b, 1.35); return V(side(Math.sign(a) * (half(z) + .0008), z), lay(z) + .0004, z); };
    const TT = a => { const b = Math.abs(a), q = b * Math.PI / 2, z = .070 + (ENDZ - .070) * Math.pow(1 - Math.cos(q), .92), lift = .0365 * Math.pow(1 - b, .55) * (1 - .22 * Math.sin(b * Math.PI)) + .0006; return V(side(Math.sign(a) * Math.min(half(z) + .0006, half(z) * (.62 + .38 * b) * Math.pow(Math.sin(q), .85)), z), lay(z) + lift, z); };
    const up = (a, v, inn = 0) => { const p0 = O(a), p3 = TT(a), rise = p3.y - p0.y, b = Math.abs(a), out = V(Math.sign(a) * foot * Math.min(1, b * 5), 0, -Math.max(0, 1 - b * 5)), p1 = p0.clone().addScaledVector(out, .0022 * Math.min(1, rise / .02)).add(V(0, rise * .50, 0)), p2 = p3.clone().lerp(p0, .40); p2.y = p3.y - rise * .10; const m = 1 - v;
      return p0.multiplyScalar(m * m * m).addScaledVector(p1, 3 * m * m * v).addScaledVector(p2, 3 * m * v * v).addScaledVector(p3, v * v * v); };
    const NU = phone ? 110 : 180, NV = phone ? 18 : 28, upper = skin(NU, NV, (u, v) => up(u * 2 - 1, v)); mesh(upper, pink, o);
    { const lin = upper.clone(), a = lin.attributes.position, n = lin.attributes.normal, f = foot > 0 ? 1 : -1; const probe = up(0, .5), i0 = Math.round(NV / 2) * (NU + 1) + Math.round(NU / 2), inward = n.getY(i0) > 0 ? -1 : 1; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) + n.getX(i) * inward * .0011, a.getY(i) + n.getY(i) * inward * .0011, a.getZ(i) + n.getZ(i) * inward * .0011); mesh(lin, nude, o).castShadow = false; }
    { const pts = []; for (let i = 0; i <= 90; i++) pts.push(TT(i / 45 - 1).add(V(0, .0001, 0))); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 200, .0010, 8), pink, o); }
    /* insole, sole and the little heel */
    mesh(skin(20, 90, (u, v) => { const z = .004 + v * (L - .005), x = (u * 2 - 1); return V(side(x * Math.max(.0001, half(z) - .0006), z), lay(z) + .0014 + .0012 * x * x, z); }), nude, o);
    mesh(skin(28, 110, (u, v) => { const z = v * L, q = u * TAU, c = Math.cos(q), n = Math.sin(q); return V(side(Math.sign(c) * Math.pow(Math.abs(c), .35) * (half(z) + .0011), z), lay(z) + (n > 0 ? .0010 : .0019) * Math.sign(n) * Math.pow(Math.abs(n), .5), z); }, true), tan, o);
    const post = v => { const e = Math.pow(1 - v, 2.6), flare = .0011 * Math.pow(v, 10); return {x: .0046 + .0205 * e + flare, z: .0050 + .0215 * e + flare, c: .2145 + .006 * Math.sin(v * Math.PI) * .6 - .003 * e}; };
    const stem = (a, b, m) => mesh(skin(40, 40, (u, v) => { const k = a + (1 - v) * (b - a), p = post(k), q = u * TAU, x = Math.cos(q) * p.x, z = Math.min(L - .001, p.c + Math.sin(q) * p.z); return V(side(x, z), (lay(z) - .0012) * (1 - k), z); }, true), m, o); stem(0, .93, pink); stem(.93, 1, tip);
    { const c = post(1), cap = mesh(new T.CircleGeometry(c.x, 24).rotateX(Math.PI / 2), tip, o); cap.position.set(side(0, c.c), .0002, c.c); }
    /* the strap round the back */
    const st = [-1, 1].map(k => [V(side(k * .0305, .124), lay(.124) + .013, .124), V(side(k * .0315, .150), lay(.150) + .027, .150), V(side(k * .0300, .190), lay(.190) + .040, .190), V(side(k * .0215, .226), lay(.226) + .0475, .226)]), curve = new T.CatmullRomCurve3([...st[0], V(side(0, .243), HI + .0515, .2435), ...st[1].reverse()]);
    mesh(sweep(curve, 90, () => [.0034, .0009], V(0, 1, 0), 14, 2), pink, o);
    o.children.forEach(m => m.position.z -= L / 2); return o;
  }
  const one = shoe(1); one.position.set(.040, .0002, .014); one.rotation.y = -.16; g.add(one); await rest();
  const two = shoe(-1); two.rotation.set(0, .42, 1.50, 'YXZ'); two.position.set(-.078, .0345, -.050); g.add(two);
  return {g, w: .285, h: .135, up: .045, pitch: .40, fill: 1.26, turn: -s * Math.PI / 2 + s * .62};
}

/* ---------- The scribbled list: a page torn out, folded in four and carried about ---------- */
async function list() {
  const g = new T.Group(), w = .115, h = .165, k = phone ? .65 : 1, cw = Math.round(920 * k), ch = Math.round(cw * h / w);
  const creased = (u, v) => Math.min(Math.abs(u - .5) * w, Math.abs(v - .5) * h);
  const paperT = await paint(cw >> 1, ch >> 1, (u, v) => { const c = creased(u, v), n = rough(u * 5, v * 7, 21, 5), f = 1 - .16 * Math.exp(-c * 900) + n * .09, stain = ss(rough(u * 2.4 + 3, v * 2.4, 31, 3), .12, .42) * .07; return [216 * f, 207 * f * (1 - stain * .6), 187 * f * (1 - stain * 1.6)]; });
  const art = scribble(wishes, cw, ch, paperT.image), map = new T.CanvasTexture(art); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const bump = await paint(384, 512, (u, v) => { const c = creased(u, v); return grey(128 + rough(u * 30, v * 40, 8, 4) * 46 + rough(u * 5, v * 7, 9, 3) * 50 - 90 * Math.exp(-c * 1500)); }, {data: true});
  const torn = u => .0016 * noise(u * 38, 3) + .0010 * noise(u * 110, 9), lie = (x, z) => .0030 + .0052 * Math.abs(noise(x * 16 + 4, z * 14)) + .0042 * Math.exp(-Math.abs(x) * 95) + .0036 * Math.exp(-Math.abs(z) * 95) + .024 * Math.pow(Math.max(0, x / w + .5 - z / h - .62), 2.1) + .010 * Math.pow(Math.max(0, -x / w - z / h - .42), 2);
  mesh(skin(phone ? 50 : 80, phone ? 70 : 110, (u, v) => { const x = (u - .5) * w, z = (.5 - v) * h - (v > .985 ? torn(u) : 0); return V(x, lie(x, z), z); }), new T.MeshStandardMaterial({map, bumpMap: bump, bumpScale: .9, roughness: .94, envMapIntensity: .55, side: T.DoubleSide}), g);
  pencil(g, w / 2 + .020, .022, -.20);
  return {g, w: .16, h: .165, up: .004, pitch: 1.0, fill: 1.42, turn: s * .29 - .06};
}

/* ---------- The objects, and where they go ---------- */
const MAKE = {cup, sketchbook, passport, heels, list}, items = [], TRIPS = things.find(o => o.kind === 'trips')?.j ?? -9;
for (const {j, kind} of things) { if (!MAKE[kind]) continue; const o = await MAKE[kind](); o.j = o.to = j; if (kind === 'passport' && TRIPS > 0) o.to = TRIPS; set.add(o.g); o.g.visible = false; items.push(o); await rest(); }
const STAGE = V(s * .12, .0008, .20), PACK = V(-s * .30, 0, -.10); pack.position.copy(PACK); pack.rotation.y = s * .42; pack.rotation.x = -.05;
const MOUTH = PACK.clone().add(V(0, H * .66, 0)), way = new T.CatmullRomCurve3([MOUTH, PACK.clone().add(V(0, H * 1.22, .03)), PACK.clone().lerp(STAGE, .45).setY(H * .98), STAGE.clone().add(V(-s * .02, .10, -.03)), STAGE]), shots = new Map(); let fov = 26;
/* Frame each object: to one side of the words on a wide screen, above them on a tall one */
function arrange(aspect, above) {
  const L = lampAt(), tall = aspect < 1, x = L.x + s * .10, z = L.z + .52; fov = tall ? 34 : 26; set.position.set(x, ground(x, z) + .19, z); set.updateMatrixWorld(true);
  key.position.copy(L).sub(set.position).add(V(0, -.02, 0)); key.target.position.set(s * .02, .05, .13); near.position.set(s * .10, .42, .82); moon.position.set(s * 1.5, 2, 2.4); moon.target.position.copy(STAGE);
  const tan = Math.tan(fov * Math.PI / 360);
  for (const o of items) { const pitch = o.pitch || .37, dir = V(-s * .30, 0, -1).normalize().multiplyScalar(Math.cos(pitch)).setY(-Math.sin(pitch)), right = V(0, 0, 0).crossVectors(dir, V(0, 1, 0)).normalize(), up = V(0, 0, 0).crossVectors(right, dir), k = o.fill || 1;
    const free = Math.max(.24, above[o.j] - .10), d = tall ? Math.max(o.w / (2 * tan * aspect * Math.min(.86, .58 * k)), o.h / (2 * tan * free * Math.min(.86, .62 * k))) : Math.max(o.w / (2 * tan * aspect * .27 * k), o.h / (2 * tan * .36 * k)), X = tall ? 0 : -s * (k > 1.2 ? .50 : .46), Y = tall ? 1 - 2 * (.10 + free * .56) : k > 1.2 ? .06 : -.04;
    const c = STAGE.clone().add(V(0, o.up ?? o.h * .5, 0)).add(set.position), at = (d, X, Y) => { const eye = c.clone().addScaledVector(dir, -d).addScaledVector(right, -X * d * tan * aspect).addScaledVector(up, -Y * d * tan); return {eye, aim: eye.clone().addScaledVector(dir, d)}; };
    shots.set(o.j, at(d, X, Y)); if (o.to !== o.j) shots.set(o.to, at(d * 1.55, 0, 0)); }
}
/* A breath of warm light around whatever has just come out */
const halo = new T.Sprite(new T.SpriteMaterial({map: await paint(128, 128, (u, v) => { const d = Math.hypot(u - .5, v - .5) * 2, k = Math.max(0, Math.exp(-d * d * 4.5) - .012); return [255 * k, 186 * k, 112 * k]; }), blending: T.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false})); halo.scale.setScalar(.52); halo.renderOrder = 4; set.add(halo);
let still = '', spread = 0;
function frame(q, t, lamp, light) {
  const first = items[0].j; let moved = openLid(ss(q, first - .70, first - .46));
  /* One at a time: each comes out of the bag, and goes back in as we move on */
  for (const o of items) { const a = ss(q, o.j - .52, o.j - .04) * (1 - ss(q, o.to + .04, o.to + .50)); o.g.visible = a > .001; if (!o.g.visible) { o.live?.(t, 0); continue; }
    const m = 1 - a; way.getPoint(a, o.g.position); o.g.rotation.y = o.turn - m * 1.6 * s; o.g.rotation.z = .16 * Math.sin(a * Math.PI) * s; o.g.scale.setScalar(.5 + .5 * ss(a, 0, .35)); if (o.live?.(t, ss(q, o.j - .16, o.j) * (1 - ss(q, o.to, o.to + .16))) === true) moved = true; }
  const lit = o => ss(q, o.j - .25, o.j) * (1 - ss(q, o.to + .06, o.to + .35)), glow = Math.max(0, ...items.map(lit));
  key.intensity = 11 * lamp * (1 + .35 * glow); near.intensity = .22 + .34 * glow; const day = ss(light, .25, 1); moon.intensity = .5 * (1 - day) + 1.6 * day; moon.color.setHex(day > .3 ? 0xffb987 : 0x9fc4ea); sky.intensity = .35 + .9 * light; scene.environmentIntensity = .75 + .5 * light;
  { const o = items.reduce((m, o) => lit(o) > lit(m) ? o : m); halo.position.copy(o.g.position).y += o.up ?? o.h * .5; halo.scale.setScalar(Math.max(.52, o.w * 2.1)); halo.material.opacity = glow * (.12 + .02 * Math.sin(t * .8)); halo.visible = glow > .01; }
  spread = ss(q, TRIPS - .5, TRIPS - .05) * (1 - ss(q, TRIPS + .05, TRIPS + .5));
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
  if (spread > .01) soften(spread, .012 * spread + .001, 1 - .52 * spread);       // everything goes soft and dark beneath the postcards
  gl.autoClear = true;
}
openLid(0);
const mouth = V(0, 0, 0);
return {draw, scene, arrange, frame, shot: j => shots.get(j), lens: () => fov, items, mouth: () => mouth.copy(MOUTH).add(set.position), rest};
}

/* The list as it is written, on paper: used for the sheet in the bag, and again when it drifts up at the end */
export function scribble(wishes, w, h, paper, only = -1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), k = w / 920, n = wishes.length; let q = 5; const r = (a, b) => { q = q * 16807 % 2147483647; return a + (b - a) * q / 2147483647; };
  if (only < 0) { if (paper) g.drawImage(paper, 0, 0, w, h); else { g.fillStyle = '#eee3ca'; g.fillRect(0, 0, w, h); }
  g.strokeStyle = 'rgba(70,104,150,.24)'; g.lineWidth = 2 * k; for (let y = h * .10; y < h * .97; y += h * .0585) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = 'rgba(176,70,60,.30)'; g.beginPath(); g.moveTo(w * .115, 0); g.lineTo(w * .115, h); g.stroke(); }
  g.fillStyle = g.strokeStyle = '#0f1a3a'; g.lineCap = 'round'; g.textBaseline = 'alphabetic';
  wishes.forEach((t, i) => { let px = 82 * k; do g.font = `500 ${px}px Caveat,cursive`; while (g.measureText(t).width > w * .78 && (px -= k)); g.save(); g.translate(w * .155 + r(-6, 12) * k, h * lineAt(i, n) + r(-5, 5) * k); g.rotate(r(-.022, .012));
    g.lineWidth = 5 * k; g.beginPath(); g.moveTo(-42 * k, -20 * k + r(-3, 3) * k); g.lineTo(-18 * k, -22 * k + r(-3, 3) * k); if (only < 0 || only === i) { g.stroke(); g.fillText(t, 0, 0); } g.restore(); });
  return c;
}
export const lineAt = (i, n) => .155 + .76 * (i + .3) / n;
