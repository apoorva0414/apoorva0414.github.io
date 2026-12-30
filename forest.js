/* The forest. Everything from the opening to the second lantern is the approved prototype, unchanged;
   beyond that, new sections of the same woodland are planted ahead of us and reused once they are behind. */
import * as T from './vendor/three-0.170.0.module.min.js';
import {onto} from './notebook.js';

const cam = new T.PerspectiveCamera(52, 1, .1, 160);
export async function makeForest(canvas, {begin = 0, wishes = [], last, room, sky: above, view, things, spots: placed, rain: storm, pairs, hung}) {
let seed = 11; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
const V = (x, y, z) => new T.Vector3(x, y, z), ss = T.MathUtils.smoothstep;

/* Where things are. There is a lantern at every stop up to the summit, and we stop a little short of each: closer when
   photos hang from its post. At a stop with words on both sides the lantern stands in the middle.
   Everything is measured from the stops that exist, so a place that isn't ready leaves no gap. */
const GAP = 19.5, photosAt = j => hung.find(h => h.stop === j), back = j => photosAt(j) ? 3.7 : 4.5, pair = j => pairs.includes(j) && cam.aspect >= 1;
const side = j => j === view ? cam.aspect < 1 ? 2.4 : 1.5 : pairs.includes(j) ? -1.3 : j % 2 ? -1.55 : 1.5;
const more = j => (j === storm ? 15 : 0) + (j === view ? 18 : 0);      // extra distance: the dark stretch before the rain, the climb out of the trees
const stand = [4, -13]; for (let j = 2; j <= last + 3; j++) stand[j] = j > view ? stand[view] : stand[j - 1] - GAP - more(j);     // on the summit we stay where we are
const lampZ = j => stand[j] - back(j);
const camZ = q => { const k = Math.min(last - 1, Math.floor(q)); return stand[k] + (stand[k + 1] - stand[k]) * (q - k); };

/* The summit: the trees shrink and stop, the path climbs, and the ground falls away into a sea of mist */
const TOP = stand[view], TREELINE = TOP + 33, RISE = 12, END = TOP - 34;
/* Sunrise is off to the right of the way we came. All angles are turns from straight ahead. */
const EAST = 75 * Math.PI / 180;

/* Mist colour depends on where you look: bright towards the moon, dark elsewhere */
const DRY = .043, WETTER = .034;      // mist thickness on a dry night, and how much the rain adds
const wet = {value: 0}, open = {value: 0}, dawn = {value: 0}, OWN_WET = 'uniform float wet,open,dawn;\n#define WET wet\n#define OPEN open\n#define DAWN dawn\n';
const MIST = `vec3 clearAt(vec3 d,float w){float h=max(d.y,0.),e=max(dot(normalize(d.xz+vec2(1e-5)),vec2(.966,-.259)),0.);
 vec3 night=mix(vec3(.062,.110,.180),vec3(.012,.027,.066),smoothstep(0.,.5,h));
 vec3 morning=mix(mix(vec3(.30,.33,.44),vec3(.96,.55,.30),e*e),mix(vec3(.09,.16,.28),vec3(.20,.27,.40),e),smoothstep(0.,.45,h));
 vec3 c=mix(night,morning,w);float s=max(dot(d,normalize(vec3(.966,-.05+.14*w,-.259))),0.);
 c=min(c+w*vec3(.26,.10,.02)*pow(s,8.),vec3(1.));
 c=mix(c,vec3(1.,.80,.56),w*.8*pow(s,70.));c=mix(c,vec3(1.,.95,.86),w*.75*pow(s,900.));
 return mix(c,vec3(1.,.985,.94),smoothstep(.9993,.9997,s)*smoothstep(.8,1.,w));}
vec3 mistAt(vec3 d){float m=max(dot(d,normalize(vec3(.06,.13,-1.))),0.);
 vec3 c=mix(vec3(.062,.108,.18),vec3(.022,.042,.085),smoothstep(-.05,.75,d.y));
 c+=(vec3(.10,.17,.225)*pow(m,5.)+vec3(.15,.19,.20)*pow(m,34.))*(1.-.8*WET);
 c*=mix(vec3(1.),vec3(.62,.66,.68),WET);if(OPEN>.001)c=mix(c,clearAt(d,DAWN),OPEN);return c;}`;
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vMist;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvMist=mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogDensity;varying vec3 vMist;\n#define WET clamp((fogDensity-' + DRY + ')/' + WETTER + ',0.,1.)\n#define OPEN fogColor.r\n#define DAWN fogColor.g\n' + MIST + '\n#endif';
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
 float dd=length(vMist);vec3 wd=normalize((vec4(vMist,0.)*viewMatrix).xyz);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,mistAt(wd),1.-exp(-pow(dd*fogDensity,1.6)));
#endif`;

const phone = matchMedia('(pointer:coarse)').matches, modest = phone && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4);
const gl = new T.WebGLRenderer({canvas, antialias: !(phone && devicePixelRatio >= 2), powerPreference: 'high-performance'});
gl.toneMapping = T.ACESFilmicToneMapping;
let dpr = Math.min(devicePixelRatio || 1, modest ? 1.1 : phone ? 1.5 : 1.75);
const scene = new T.Scene(); scene.fog = new T.FogExp2(0x14243a, DRY);


/* Sky */
const sky = new T.Mesh(new T.SphereGeometry(140, 32, 20), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, fog: false, uniforms: {wet, open, dawn},
 vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}',
 fragmentShader: OWN_WET + MIST + 'varying vec3 d;void main(){gl_FragColor=vec4(mistAt(normalize(d)),1.);}'}));
sky.renderOrder = -5; sky.frustumCulled = false; scene.add(sky);

/* Land */
const pathX = z => 1.5 * Math.sin(z * .085 + .5) + .7 * Math.sin(z * .19);
const low = (x, z) => { const d = Math.abs(x - pathX(z)), b = Math.min(1, Math.max(0, (d - 1.1) / 6)); return b * b * 1.7 + .16 * Math.sin(x * .7 + z * .4) * b + .1 * Math.sin(x * 1.9 - z * 1.3) * Math.min(1, d / 2) - z * .012; };
const crag = (a, b) => 1 - Math.abs(Math.sin(a + 1.3 * Math.sin(b)));
const land = (x, z) => { const y = low(x, z); if (z > TREELINE) return y;
  const s = TREELINE - z, up = ss(s, 0, 31), d = Math.abs(x - pathX(z)), away = Math.max(0, d - 4.5), over = Math.max(0, TOP - 8 - z);
  const rock = ss(s, 8, 26) * Math.min(1, Math.max(0, (d - .8) / 2.6)) * (.7 * crag(x * .42, z * .37) + .34 * crag(z * .95 + 2, x * .8) + .14 * crag(x * 2.1, z * 1.9) - .3);
  return y + rock + RISE * up - Math.pow(away, 1.45) * .24 * ss(s, 6, 34) - Math.pow(over, 1.5) * .3; };
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const dirt = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#8b8b8b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = rr(70, 190) | 0; g.fillStyle = `rgba(${v},${v},${v},${rr(.1, .5)})`; g.beginPath(); g.ellipse(R() * w, R() * h, rr(.6, 4.5), rr(.5, 2), R() * 3.1, 0, 7); g.fill(); } });
dirt.wrapS = dirt.wrapT = T.RepeatWrapping; dirt.repeat.set(26, 30);
const groundM = new T.MeshStandardMaterial({map: dirt, bumpMap: dirt, bumpScale: 2.5, vertexColors: true, roughness: .82});
/* Shape a flat sheet into ground. Slopes are worked out from the land itself, so neighbouring sections meet without a seam. */
const finish = job => { for (const _ of job); };
function* shape(g) {
  const a = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color, e = .24;
  for (let i = 0; i < a.count; i++) {
    if (i % 700 === 699) yield;
    const x = a.getX(i), z = a.getZ(i), d = Math.abs(x - pathX(z)), k = Math.min(1, Math.max(0, (d - .55 - .25 * Math.sin(z * 2.1 + x)) / .9));
    a.setY(i, land(x, z)); c.setXYZ(i, .40 + (.075 - .40) * k, .37 + (.12 - .37) * k, .34 + (.085 - .34) * k);
    const nx = land(x - e, z) - land(x + e, z), nz = land(x, z - e) - land(x, z + e), l = Math.hypot(nx, 2 * e, nz);
    n.setXYZ(i, nx / l, 2 * e / l, nz / l); u.setXY(i, (x + 45) / 90, (17 - z) / 110);
  }
  a.needsUpdate = n.needsUpdate = u.needsUpdate = c.needsUpdate = true;
}
/* On a phone the ground is fine-grained near the path and coarser out in the dark, where nobody can tell */
const sheet = (len, rows) => { const g = new T.PlaneGeometry(90, len, phone ? 92 : 190, phone ? Math.round(rows * .62) : rows).rotateX(-Math.PI / 2);
  if (phone) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i) / 45; a.setX(i, Math.sign(u) * 45 * (.3 * Math.abs(u) + .7 * Math.pow(Math.abs(u), 2.2))); } } g.setAttribute('color', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)); return g; };
const first = new T.Group(); scene.add(first);          // the prototype's stretch: z 17 to -93
{ const g = sheet(110, 230).translate(0, 0, -38); finish(shape(g)); const m = new T.Mesh(g, groundM); m.frustumCulled = false; first.add(m); }

/* Two master trees, copied at random turns and sizes */
function join(list) { const o = {position: [], normal: [], uv: []}; for (let g of list) { if (g.index) g = g.toNonIndexed(); for (const k in o) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i++) o[k].push(a[i]); } }
 const g = new T.BufferGeometry(); for (const k in o) g.setAttribute(k, new T.Float32BufferAttribute(o[k], k === 'uv' ? 2 : 3)); return g; }
const UP = V(0, 1, 0);
function limb(a, b, r0, r1, n = 5) { const d = b.clone().sub(a), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, n, 1, true); g.translate(0, L / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.normalize())); return g.translate(a.x, a.y, a.z); }
const barkT = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const v = rr(30, 170) | 0; g.strokeStyle = `rgba(${v},${v},${v},.5)`; g.lineWidth = rr(.6, 3); const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-4, 4), y + rr(10, 50)); g.stroke(); } });
barkT.wrapS = barkT.wrapT = T.RepeatWrapping;
const bark = new T.MeshStandardMaterial({color: 0x5b5450, map: barkT, bumpMap: barkT, bumpScale: 4, roughness: .95});
const boughT = canvasTex(256, 128, (g, w, h) => { g.lineCap = 'round';
 const spray = (x0, y0, x1, y1, n, len) => { for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, a = Math.atan2(y1 - y0, x1 - x0), l = len * (1 - t * .55); for (const s of [-1, 1]) { const v = rr(70, 150) | 0; g.strokeStyle = `rgb(${v * .62 | 0},${v},${v * .8 | 0})`; g.lineWidth = 1.7; const q = a + s * rr(.5, 1); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(q) * l, y + Math.sin(q) * l); g.stroke(); } } };
 spray(0, 64, 250, 64, 70, 15); for (let i = 1; i < 12; i++) { const x = i * 20, l = (1 - i / 13) * 66 + 10; for (const s of [-1, 1]) spray(x, 64, x + l * .8, 64 + s * l * .72, 26, 11); } });
const needles = new T.MeshLambertMaterial({color: 0x34504f, map: boughT, alphaTest: .32, side: T.DoubleSide});
/* Soft, even light on leaves: every card shares its plant's outward direction */
const soft = m => { m.onBeforeCompile = h => h.fragmentShader = h.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); return m; };
soft(needles);
function round(g, up, y0 = 0) { const a = g.attributes.position, n = g.attributes.normal, v = V(); for (let i = 0; i < a.count; i++) { v.set(a.getX(i), (a.getY(i) - y0) * .02 + up, a.getZ(i)).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g; }
function pine() { const wood = [], leaf = []; let a = V(0, -.6, 0); for (let i = 1; i <= 8; i++) { const b = V(rr(-.1, .1), i * 2.1 - .6, rr(-.1, .1)); wood.push(limb(a, b, .27 * (1 - (i - 1) / 8.6), .27 * (1 - i / 8.6), 8)); a = b; }
 for (let i = 0; i < 16; i++) { const y = rr(1.4, 5.5), q = R() * 6.3, l = rr(.5, 1.7); wood.push(limb(V(0, y, 0), V(Math.cos(q) * l, y - rr(-.1, .45), Math.sin(q) * l), .03, .006, 3)); }
 for (let y = 3.6; y < 16; y += .4) { const t = (y - 3.6) / 12.4, l = (3.3 * (1 - t) + .45) * (.72 + .28 * Math.sin(t * 9)); for (let k = 0; k < 6; k++) { const s = l * rr(.7, 1.15), g = new T.PlaneGeometry(s, s * .62); g.translate(s / 2, 0, 0); g.rotateX(-Math.PI / 2 + rr(-.95, .95)); g.rotateZ(-rr(.15, .6)); g.rotateY(R() * 6.3); g.translate(0, y + rr(-.2, .2), 0); leaf.push(g); } }
 return [join(wood), round(join(leaf), 2.4)]; }
function oldTree() { const w = []; (function grow(a, dir, len, r, d) { let c = a; const n = d > 3 ? 5 : 3; for (let i = 0; i < n; i++) { dir = dir.clone().add(V(rr(-.26, .26), rr(-.05, .2), rr(-.26, .26))).normalize(); const b = c.clone().addScaledVector(dir, len / n), r1 = r * (1 - .38 / n * 1.3); w.push(limb(c.clone().addScaledVector(dir, i ? -r * .5 : 0), b, r, r1, d > 3 ? 9 : d > 1 ? 5 : 3)); c = b; r = r1; if (d > 0 && (i > 0 || d < 4)) grow(c, dir.clone().multiplyScalar(.55).add(V(rr(-1, 1), rr(-.1, .75), rr(-1, 1))).normalize(), len * rr(.42, .66), r * .52, d - 1); } })(V(0, -.5, 0), V(.05, 1, 0), 9, .42, 4); return join(w); }
const spots = (n, min, max, far, z0 = 9, z1 = -82) => { const o = []; let guard = 0; while (o.length < n && guard++ < n * 60) { const z = rr(z0, z1), s = R() < .5 ? -1 : 1, x = pathX(z) + s * (min + Math.pow(R(), 1.35) * (max - min)); if (o.every(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 > far)) o.push([x, z]); } return o; };
const D = new T.Object3D();
function* put(m, at, tilt = .05) { for (let i = 0; i < at.length; i++) { if (i % 150 === 149) yield; const [x, z, q, s, t] = at[i]; D.position.set(x, land(x, z), z); D.rotation.set(t * tilt, q, -t * tilt); D.scale.setScalar(s); D.updateMatrix(); m.setMatrixAt(i, D.matrix); } m.count = at.length; m.instanceMatrix.needsUpdate = true; }
function plant(gm, mt, at, tilt, home) { const m = new T.InstancedMesh(gm, mt, at.length); finish(put(m, at, tilt)); m.frustumCulled = false; home.add(m); return m; }
const dress = (a, lo, hi) => a.map(([x, z]) => [x, z, R() * 6.3, rr(lo, hi) * (z > TREELINE + 32 ? 1 : .24 + .76 * ss(z - TREELINE, 0, 32)), rr(-1, 1)]).filter(t => t[1] > TREELINE + 1);
const pines = [], passed = [];           // the first trees, farthest first, so the ones we have passed can be left out
const line = at => at.sort((a, b) => a[1] - b[1]), early = (m, at) => passed.push([m, at.map(t => t[1])]);
for (let k = 0; k < 2; k++) { const [w, l] = pine(), at = line(dress(spots(120, 3.1, 32, 3.4), .75, 1.5)); pines.push([w, l]); early(plant(w, bark, at, .05, first), at); early(plant(l, needles, at, .05, first), at); }
const oldG = oldTree(); { const at = line(dress(spots(30, 2.7, 15, 14), .8, 1.25)); early(plant(oldG, bark, at, .1, first), at); }

/* Undergrowth */
const bladeT = canvasTex(128, 128, (g, w, h) => { g.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = 64 + rr(-26, 26), v = rr(70, 150) | 0; g.strokeStyle = `rgb(${v * .7 | 0},${v},${v * .72 | 0})`; g.lineWidth = rr(1.5, 3.2); g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + rr(-6, 6), 70, x + rr(-44, 44), rr(12, 84)); g.stroke(); } });
const tuft = round(join([0, 1.05, 2.1].map(q => new T.PlaneGeometry(.8, .55).translate(0, .24, 0).rotateY(q))), 1.4);
const blades = (n, z0, z1) => { const o = []; for (let i = 0; i < n; i++) { const z = rr(z0, z1), s = R() < .5 ? -1 : 1; o.push([pathX(z) + s * (1.05 + Math.pow(R(), 1.25) * 9), z, R() * 6, rr(.3, .95), 0]); } return o; };
const grassM = soft(new T.MeshLambertMaterial({color: 0x6d8c80, map: bladeT, alphaTest: .35, side: T.DoubleSide}));
plant(tuft, grassM, blades(3000, 8, -46), .05, first);

/* The woodland further on: a few sections, re-planted ahead of us as we go. The same section always
   grows back the same way, so walking back shows the same forest. */
const LEN = 30, rings = [];
let turf = modest ? 900 : Infinity, wood = 40;                                   // how much grass each section may show (lowered on slow devices)
function ring(start, reach, copies, make, fill) {
  const slots = Array.from({length: copies}, () => ({i: -1, ...make()}));
  slots.forEach(s => s.all.forEach(m => { m.visible = false; m.frustumCulled = false; scene.add(m); }));
  rings.push({slots, want(z) { const o = [], b = Math.floor((start - Math.max(z - reach, END)) / LEN), a = Math.max(0, Math.min(Math.floor((start - z - 9) / LEN), b - copies + 1)); for (let i = b; i >= a && o.length < copies; i--) o.push(i); return o; },
    *fill(s, i) { s.i = i; s.ready = false; s.z1 = start - (i + 1) * LEN; s.all.forEach(m => m.visible = false); seed = 7919 + i * 104729 + start * -31 | 0; if (seed <= 0) seed += 2147483646; yield* fill(s, start - i * LEN, start - (i + 1) * LEN); s.ready = true; }});
}
ring(-93, 74, 4, () => { const g = sheet(LEN, 62), m = new T.Mesh(g, groundM); m.userData.z = g.attributes.position.array.slice(); return {all: [m]}; },
  function* (s, z0) { const g = s.all[0].geometry, a = g.attributes.position, base = s.all[0].userData.z; for (let i = 0; i < a.count; i++) a.setZ(i, base[i * 3 + 2] + z0 - LEN / 2); yield* shape(g); });
ring(-82, 74, 4, () => { const im = (g, m, n) => new T.InstancedMesh(g, m, n); return {all: [im(pines[0][0], bark, 40), im(pines[0][1], needles, 40), im(pines[1][0], bark, 40), im(pines[1][1], needles, 40), im(oldG, bark, 10)]}; },
  function* (s, z0, z1) { for (let k = 0; k < 2; k++) { const at = dress(spots(40, 3.1, 32, 3.4, z0, z1), .75, 1.5).slice(0, wood); yield; yield* put(s.all[k * 2], at); yield; yield* put(s.all[k * 2 + 1], at); yield; } yield* put(s.all[4], dress(spots(10, 2.7, 15, 14, z0, z1), .8, 1.25).filter(t => t[1] > TREELINE + 22), .1); });
ring(-46, 46, 3, () => ({all: [new T.InstancedMesh(tuft, grassM, 1667)]}), function* (s, z0, z1) { const all = blades(1667, z0, z1); yield; yield* put(s.all[0], all.filter((b, i) => b[1] > TREELINE - 4 || i % 4 === 0 && b[1] > TREELINE - 14).map(b => { if (b[1] < TREELINE) b[3] *= .55; return b; }).slice(0, turf)); });
/* New woodland is planted a little at a time while we walk, far off in the mist, so nothing stutters.
   When we have just jumped somewhere it all happens at once, behind the veil. */
let job = null, jobSeed = 0, turning = false;
function grow(z, all) {
  first.visible = z > -103;
  if (first.visible) for (const [m, zs] of passed) { let n = zs.length; while (n && zs[n - 1] > z + 9) n--; m.count = n; }
  for (const r of rings) for (const s of r.slots) { const on = !!s.ready && (turning || s.z1 < z + 12); for (const m of s.all) m.visible = on; }      // don't draw what is behind us, except when we look back
  const until = performance.now() + 2;
  for (;;) {
    if (!job) for (const r of rings) { const want = r.want(z), i = want.find(i => !r.slots.some(s => s.i === i)); if (i === undefined) continue; const s = r.slots.find(s => !want.includes(s.i)); if (s) { job = r.fill(s, i); jobSeed = 1; break; } }
    if (!job) return;
    const keep = seed; seed = jobSeed; const done = job.next().done; jobSeed = seed; seed = keep; if (done) job = null;
    if (!all && performance.now() > until) return;
  }
}

/* Lights */
const dusk = new T.HemisphereLight(0x86a9cc, 0x16242a, 1.05); scene.add(dusk);
const moon = new T.DirectionalLight(0xbcd8f0, 1.7); moon.position.set(6, 24, -44); scene.add(moon);

/* Lanterns: one for the summit and four that are always the nearest others, and two real lights that travel with us */
const glowT = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,205,125,.62)'); q.addColorStop(.1, 'rgba(255,184,96,.46)'); q.addColorStop(.3, 'rgba(255,158,66,.2)'); q.addColorStop(.6, 'rgba(255,140,50,.06)'); q.addColorStop(1, 'rgba(255,130,40,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
const iron = new T.MeshStandardMaterial({color: 0x2a2623, roughness: .55, metalness: .6});
function lantern(s) { const g = new T.Group(), add = (gm, mt) => g.add(new T.Mesh(gm, mt));
 add(join([limb(V(0, -.4, 0), V(.03, 1.2, 0), .075, .062, 7), limb(V(.03, 1.2, 0), V(-.02, 2.35, .02), .062, .05, 7), limb(V(-.01, 2.12, 0), V(.62 * s, 2.26, 0), .036, .026, 6), limb(V(0, 1.72, 0), V(.32 * s, 2.18, 0), .026, .02, 5)]), bark);
 const L = new T.Group(); L.position.set(.56 * s, 2.22, 0); g.add(L);
 const hang = (gm, mt, y, x = 0, z = 0) => { const m = new T.Mesh(gm, mt); m.position.set(x, y, z); L.add(m); return m; };
 hang(new T.CylinderGeometry(.006, .006, .16, 4), iron, -.08); hang(new T.TorusGeometry(.045, .009, 6, 16), iron, -.17);
 hang(new T.ConeGeometry(.17, .13, 6), iron, -.27); hang(new T.CylinderGeometry(.125, .14, .035, 6), iron, -.69); hang(new T.CylinderGeometry(.14, .125, .025, 6), iron, -.345);
 for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283 + .52; hang(new T.CylinderGeometry(.009, .009, .34, 4), iron, -.52, Math.sin(q) * .122, Math.cos(q) * .122); }
 const glass = hang(new T.CylinderGeometry(.108, .108, .31, 6, 1, true), new T.MeshBasicMaterial({color: 0xffa040, transparent: true, opacity: .35, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false}), -.52);
 const flame = hang(new T.SphereGeometry(.042, 12, 12).scale(1, 1.9, 1), new T.MeshBasicMaterial({color: 0xfff0c4, fog: false, toneMapped: false, transparent: true}), -.53); flame.renderOrder = 7;
 const halo = new T.Sprite(new T.SpriteMaterial({map: glowT, depthWrite: false, transparent: true, fog: false})); halo.position.y = -.52; halo.renderOrder = 6; L.add(halo);
 g.visible = false; scene.add(g); return {g, L, glass, flame, halo, j: -1}; }
const lanterns = [1, -1, 1, -1, -1].map(lantern);             // two hang from the left, two from the right, and the summit's
const lampAt = (j, out = V()) => { const z = lampZ(j), x = pathX(z) + side(j), s = side(j) < 0 ? 1 : -1; return out.set(x + .56 * s, land(x, z) + 1.7, z); };
const lights = [0, 1].map(() => { const l = new T.PointLight(0xffa552, 0, 16, 1.7); scene.add(l); return l; });
const here = V(), there = V();

/* Drifting mist */
const puffT = canvasTex(256, 256, g => { for (let i = 0; i < 90; i++) { const a = R() * 6.3, d = Math.pow(R(), .8) * 72, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .62, r = rr(18, 52), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.085)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } });
const time = {value: 0}, PUFFS = 46, STEP = 1.45;
const puffs = (() => { const base = new T.PlaneGeometry(1, 1), g = new T.InstancedBufferGeometry(); g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
 g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3)); g.setAttribute('s', new T.InstancedBufferAttribute(new Float32Array(PUFFS * 2), 2)); g.instanceCount = PUFFS;
 const m = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {wet, open, dawn, t: time, map: {value: puffT}, lamp: {value: here}, warm: {value: 0}, lamp2: {value: there}, warm2: {value: 0}},
 vertexShader: 'attribute vec3 o;attribute vec2 s;uniform float t;varying vec2 u;varying float f;varying vec3 w;void main(){u=uv;vec3 c=o;c.x+=sin(t*.07+s.y)*2.2;c.y+=sin(t*.11+s.y*2.)*.2;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*vec2(s.x,s.x*.42);f=smoothstep(1.5,8.,-v.z)*(1.-smoothstep(30.,55.,-v.z));w=(vec4(v.xyz,0.)*viewMatrix).xyz+cameraPosition;gl_Position=projectionMatrix*v;}',
 fragmentShader: OWN_WET + MIST + 'uniform sampler2D map;uniform vec3 lamp,lamp2;uniform float warm,warm2;varying vec2 u;varying float f;varying vec3 w;void main(){float a=texture2D(map,u).a;vec3 c=mistAt(normalize(w-cameraPosition))*1.3+vec3(.02,.035,.05);float l=distance(w,lamp),k=distance(w,lamp2);c=mix(c,vec3(.86,.52,.24),min(.9,warm/(1.+l*l*.5)+warm2/(1.+k*k*.5)));gl_FragColor=vec4(c,a*f*(.62+.2*wet)*(1.-.75*open));}'}));
 m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; })();
const puffIs = new Array(PUFFS).fill(-1);
const puffAt = pz => { const x = pathX(pz) + rr(-10, 10); return [x, land(x, pz) + rr(.2, 1.9), pz, rr(7, 15), R() * 6.3]; };
const firstPuffs = Array.from({length: PUFFS}, (_, n) => puffAt(4 - n * STEP));   // the prototype's own drifts of mist
function drift(z) { const lo = Math.max(0, Math.floor((4 - z) / STEP) - 1), o = puffs.geometry.attributes.o, s = puffs.geometry.attributes.s; let moved = false;
 for (let n = lo; n < lo + PUFFS; n++) { const k = n % PUFFS; if (puffIs[k] === n) continue; puffIs[k] = n; moved = true; seed = 40503 + n * 7907; for (let i = 0; i < 4; i++) R(); const q = firstPuffs[n] || puffAt(4 - n * STEP); o.setXYZ(k, q[0], q[1], q[2]); s.setXY(k, q[3], q[4]); }
 if (moved) o.needsUpdate = s.needsUpdate = true; }

/* Moonbeams */
const beamT = canvasTex(64, 256, g => { const im = g.createImageData(64, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) { const i = (y * 64 + x) * 4, a = Math.pow(Math.sin(x / 63 * 3.1416), 2.2) * Math.pow(Math.sin(Math.min(1, y / 255) * 3.1416), .9); im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = a * 255; } g.putImageData(im, 0, 0); });
const beams = [[-3.4, -21, 2.4, .42], [2.6, -25, 3.4, .36], [5.6, -19, 1.7, .5], [-7, -27, 3.6, .3], [.4, -31, 2.6, .4]].map(([x, z, w, q], i) => { const m = new T.Mesh(new T.PlaneGeometry(w, 20), new T.MeshBasicMaterial({map: beamT, color: 0x9fc6e2, transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide})); m.rotation.z = -q; m.renderOrder = 2; m.userData = {k: i, x: x - pathX(z), z}; m.frustumCulled = false; scene.add(m); return m; });

/* Fireflies and dust: one cloud that always surrounds us */
const dust = (() => { const N = 420, a = [], b = []; for (let i = 0; i < N; i++) { const z = rr(6, -42); a.push(rr(-8, 8), rr(.2, 5), z); b.push(R() * 6.3, i < 70 ? 1 : 0, rr(.6, 1.4)); }
 const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('b', new T.Float32BufferAttribute(b, 3));
 const m = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {wet, open, t: time, h: {value: 900}, z: {value: 4}},
 vertexShader: 'attribute vec3 b;uniform float t,h,z,wet,open;varying vec4 c;void main(){vec3 q=position;q.z=z+2.-mod(z+2.-q.z,48.);q.x+=1.5*sin(q.z*.085+.5)+.7*sin(q.z*.19);q.y-=q.z*.012;q+=vec3(sin(t*.3+b.x*3.),sin(t*.23+b.x*5.)*.7,cos(t*.27+b.x*2.))*.8;vec4 v=viewMatrix*vec4(q,1.);float tw=.5+.5*sin(t*(.8+b.z)+b.x*7.);c=b.y>.5?vec4(1.,.76,.38,.15+.85*tw*tw):vec4(.62,.8,.95,.12+.22*tw);c.a*=smoothstep(.6,2.5,-v.z)*(1.-smoothstep(18.,34.,-v.z))*(1.-wet)*(1.-open);gl_PointSize=min(h*(b.y>.5?.085:.035)*b.z/-v.z,h*.03);gl_Position=projectionMatrix*v;}',
 fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)-.007;gl_FragColor=vec4(mix(c.rgb,vec3(1.),exp(-d*d*40.)*.6),max(a,0.)*c.a);}'}));
 m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m; })();

/* Rain: a box of falling drops that stays around us. Far from the lantern they are barely there;
   near it they catch its light. */
const rain = (() => { const N = 1500, g = new T.InstancedBufferGeometry(), base = new T.PlaneGeometry(1, 1), a = [], b = []; g.index = base.index; g.attributes.position = base.attributes.position; g.attributes.uv = base.attributes.uv;
 for (let i = 0; i < N; i++) { a.push(R(), R(), R()); b.push(i / N, R()); }
 g.setAttribute('a', new T.InstancedBufferAttribute(new Float32Array(a), 3)); g.setAttribute('b', new T.InstancedBufferAttribute(new Float32Array(b), 2)); g.instanceCount = N;
 const pu = puffs.material.uniforms, m = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {t: time, fall: {value: 0}, lamp: pu.lamp, lamp2: pu.lamp2, warm: pu.warm, warm2: pu.warm2},
 vertexShader: `attribute vec3 a;attribute vec2 b;uniform float t,fall,warm,warm2;uniform vec3 lamp,lamp2;varying vec2 u;varying vec4 c;
 void main(){u=uv;vec3 B=vec3(15.,10.,16.),o=cameraPosition+vec3(0.,1.,-5.),p=a*B,way=normalize(vec3(.07,-1.,.02));
 p+=way*t*(7.5+3.*b.y);p=mod(p-o+B*.5,B)-B*.5+o;
 float d=distance(p,cameraPosition),l=distance(p,lamp),k=distance(p,lamp2),near=warm/(1.+l*l*.4)+warm2/(1.+k*k*.4);
 vec3 side=normalize(cross(way,cameraPosition-p));
 p+=way*position.y*(.24+.2*b.y)+side*position.x*(.0035+.0013*d);
 c=vec4(mix(vec3(.5,.62,.72),vec3(1.,.74,.42),min(1.,near*3.4)),(.19+1.9*near)*smoothstep(.5,1.6,d)*(1.-smoothstep(6.,12.5,d))*smoothstep(b.x,b.x+.06,fall*1.06));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader: 'varying vec2 u;varying vec4 c;void main(){float x=1.-abs(u.x*2.-1.);gl_FragColor=vec4(c.rgb,c.a*x*smoothstep(0.,.5,u.y)*smoothstep(1.,.75,u.y));}'}));
 m.frustumCulled = false; m.renderOrder = 5; m.visible = false; scene.add(m); return m; })();

/* The backpack, set down on a flat rock by the summit's lantern, and what comes out of it (bag.js). Only if there is a bag.
   Its twin stands open and empty by the first lantern. */
let den = null, lost = false; const empty = new T.Group(); empty.visible = false; scene.add(empty);
let started; const unpacked = new Promise(ok => started = ok);
async function pack() {
  const {makeBag} = await import('./bag.js'), s = side(view) < 0 ? 1 : -1, d = await makeBag(T, gl, {things, spots: placed, inward: s, lampAt: () => lampAt(view), ground: land, phone, wishes, first(o) { o.scale.setScalar(1.5); empty.add(o); started(); }});
  /* hand everything to the graphics card in small pieces too, so the walk never stutters */
  await gl.compileAsync(d.scene, cam); const maps = new Set(); d.scene.traverse(o => o.material && Object.values(o.material).forEach(v => v?.isTexture && maps.add(v))); d.items.forEach(o => o.pages?.forEach(p => maps.add(p))); for (const m of maps) { gl.initTexture(m); await d.rest(); }
  den = d; arrange();
}

/* Camera */
const eye = V(), look = V(), ahead = V(), to = V();
/* Where to look when standing at stop j: the lantern to one side and the words to the other, or the lantern in the middle,
   or, on a tall screen, above the words. With photos on the post, they get the best of the space. */
const HOOK = 1.40, LOW = .70;                 // the heights photos hang between
function gaze(j, out) {
  lampAt(j, out); const h = photosAt(j), shownHere = h && !h.box.classList.contains('inline'), d = back(j), x = out.x + (shownHere ? (side(j) < 0 ? -.28 : .28) : 0), floor = out.y - 1.7;
  if (cam.aspect < 1) {
    /* No sky left above the words: the lantern moves to the edge of the screen, its post beyond it, so it never shines behind the heading */
    if (!shownHere) return out.add(V(room[j] < .16 ? (side(j) < 0 ? 1 : -1) * d * tanV() * cam.aspect * .93 : 0, -(1 - 2 * room[j]) * 2.3 * d / 4.5, 0));
    const top = .085, half = d * tanV(), have = Math.max(.1, above[j] - top) * 2 * half, low = Math.min(.50, Math.max(.34, 2.24 - have)), high = Math.min(2.3, low + have), mid = floor + (low + high) / 2;
    return out.set(x, mid - (1 - (top + above[j])) * half, out.z);
  }
  if (pair(j)) return out.set(shownHere ? x : out.x, out.y + (shownHere ? -.42 : -.05), out.z);
  const off = Math.min(1.9, cam.aspect * 1.05) * d / 4.5 + (shownHere ? .12 : 0);
  return out.set(x + (side(j) < 0 ? off : -off), out.y + (shownHere ? -.28 : .12), out.z);
}
/* On the summit we turn round to the sunrise */
const wideLens = () => innerWidth < innerHeight ? 62 : 52, tanV = () => Math.tan(wideLens() * Math.PI / 360);
function facing() { const v = tanV(); return cam.aspect < 1 ? [EAST, -Math.atan(.5 * v)] : [EAST + Math.atan(.64 * v * cam.aspect), Math.atan(.1 * v)]; }
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const towards = ([turn, tilt], out) => out.set(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), -Math.cos(turn) * Math.cos(tilt)).multiplyScalar(13).add(eye);
/* At the bag we step up close and kneel */
const isThing = j => !!den && j > view, eyeA = V(), eyeB = V(), aim = V(); let lens = 52, close = 0;
const standing = (j, out) => { if (isThing(j)) return out.copy(den.shot(j).eye); const z = stand[j]; return out.set(pathX(z), land(pathX(z), z) + 1.62, z); };
const turnTo = p => { const x = p.x - eye.x, y = p.y - eye.y, z = p.z - eye.z; return [Math.atan2(x, -z), Math.atan2(y, Math.hypot(x, z))]; };
function pose(q) {
  const k = Math.min(last - 1, Math.floor(q)), f = q - k, z = camZ(q), az = z - 13;
  eye.set(pathX(z), land(pathX(z), z) + 1.62, z); lens = wideLens(); close = 0;
  if (k >= view) {
    if (!den) { towards(facing(), look); return; }
    const A = k > view, go = A ? ss(f, 0, 1) : .22 * ss(f, .2, .5) + .78 * ss(f, .52, 1), next = den.shot(k + 1);
    eye.copy(standing(k, eyeA)).lerp(standing(k + 1, eyeB), go); close = A ? 1 : go;
    if (A) { aim.copy(den.shot(k).aim).lerp(next.aim, go); const away = Math.sin(Math.PI * f); aim.lerp(den.mouth(), .6 * away * away); eye.addScaledVector(to.copy(eye).sub(aim).normalize(), .5 * away * away); }      // lean back to see some things go in and the next come out
    else { aim.copy(next.aim); aim.y += .62 * (1 - ss(f, .5, .92)); }                 // first the lantern and the bag beneath it, then the things themselves
    towards(A ? turnTo(aim) : mix(facing(), turnTo(aim), ss(f, 0, .55)), look);
    lens += (den.lens() - lens) * close; return;
  }
  ahead.set(pathX(az) * .8, eye.y + .75, az); if (az < TREELINE) ahead.y = Math.max(ahead.y, land(pathX(az), az) + 1.4);
  look.copy(ahead); look.lerp(gaze(k, to), 1 - ss(f, 0, .3));
  if (k + 1 === view) look.lerp(towards(facing(), to), ss(f, .58, 1)); else look.lerp(gaze(k + 1, to), ss(f, .35, 1));
}

/* ---------- Above the trees ---------- */
const warm = new T.Color(0xffc9a0), SEA = land(pathX(TOP), TOP) - 7;
const cloudT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { const x = R() * w, y = R() * h, rad = rr(12, 58), a = rr(.05, .17); for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const q = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } } });
cloudT.wrapS = cloudT.wrapT = T.RepeatWrapping; cloudT.colorSpace = T.NoColorSpace;
const aloft = new T.Group(); aloft.visible = false; scene.add(aloft);
const hang2 = (g, m, order) => { const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = order; aloft.add(o); return o; };
/* The sea of mist the forest disappears into */
const sea = hang2(new T.CircleGeometry(150, 48).rotateX(-Math.PI / 2), new T.ShaderMaterial({transparent: true, depthWrite: false, fog: false, uniforms: {wet, open, dawn, t: time, map: {value: cloudT}, a: {value: 0}},
  vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
  fragmentShader: OWN_WET + MIST + `uniform sampler2D map;uniform float t,a;varying vec3 w;void main(){vec3 d=w-cameraPosition;float l=length(d);d/=l;
   float n=texture2D(map,w.xz*.011+t*.0016).r*.6+texture2D(map,w.zx*.031-t*.003).r*.4,k=smoothstep(.22,.85,n),e=max(dot(normalize(d.xz),vec2(.966,-.259)),0.);
   vec3 c=mix(mix(vec3(.05,.085,.14),vec3(.17,.255,.35),k),mix(vec3(.30,.30,.42),mix(vec3(.62,.58,.64),vec3(1.,.72,.52),e*e),k),dawn);
   c=mix(c,mistAt(normalize(vec3(d.x,.012,d.z))),smoothstep(45.,140.,l));gl_FragColor=vec4(c,a*smoothstep(5.,22.,l)*mix(.62+.38*k,1.,smoothstep(20.,60.,l)));}`}), 1);
sea.position.y = SEA;
/* Far ridges standing in it, paler with distance */
const ridges = [[62, 5.5, .28, 1], [88, 9, .52, 5], [120, 14, .74, 9]].map(([rad, high, pale, k]) => { const n = 300, pos = [], idx = []; for (let i = 0; i <= n; i++) { const q = i / n * Math.PI * 2, sharp = (f, o) => 1 - Math.abs(Math.sin(q * f + o + .5 * Math.sin(q * f * .7 + o))), h = high * (.12 + .5 * sharp(2.5, k) * (.6 + .4 * Math.sin(q * 3 + k)) + .34 * sharp(5.5, k * 2) + .16 * sharp(12, k) + .07 * sharp(27, k * 3)) * (1 - .55 * Math.pow(Math.max(0, Math.cos(q - Math.atan2(-.259, .966))), 6)); pos.push(Math.cos(q) * rad, -6, Math.sin(q) * rad, Math.cos(q) * rad, Math.max(.4, h), Math.sin(q) * rad); if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = hang2(g, new T.ShaderMaterial({side: T.DoubleSide, transparent: true, depthWrite: false, fog: false, uniforms: {wet, open, dawn, a: {value: 0}},
    vertexShader: 'varying vec3 w;varying float y;void main(){y=position.y;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: OWN_WET + MIST + `uniform float a;varying vec3 w;varying float y;void main(){vec3 d=normalize(w-cameraPosition),h=mistAt(normalize(vec3(d.x,.01,d.z)));vec3 c=mix(mix(vec3(.018,.036,.075),vec3(.20,.20,.33),dawn),h,${pale});c=mix(h,c,smoothstep(-1.5,3.5,y));gl_FragColor=vec4(c,a);}`}), -3 - rad / 1000); return m; });
/* Stars */
const starM = (extra, vs) => new T.ShaderMaterial({transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, uniforms: {t: time, a: {value: 0}, h: {value: 900}, ...extra}, vertexShader: vs, fragmentShader: 'varying float c;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(.86,.93,1.,(exp(-d*d*6.)-.002)*c+exp(-d*d*60.)*c);}'});
const stars = (() => { const a = [], b = []; seed = 2027; for (let i = 0; i < 1100; i++) { const y = Math.pow(R(), .8), q = R() * 6.2832, l = Math.sqrt(1 - y * y); a.push(Math.cos(q) * l * 130, y * 130 + 1, Math.sin(q) * l * 130); b.push(Math.pow(R(), 4), R() * 6.3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setAttribute('b', new T.Float32BufferAttribute(b, 2));
  const m = new T.Points(g, starM({}, 'attribute vec2 b;uniform float t,a,h;varying float c;void main(){vec4 v=modelViewMatrix*vec4(position,1.);c=a*(.22+.75*b.x)*(.8+.2*sin(t*(.6+b.y*.3)+b.y*9.))*smoothstep(0.,.14,position.y/130.);gl_PointSize=h*(.0045+.0085*b.x);gl_Position=projectionMatrix*v;}'));
  m.frustumCulled = false; m.renderOrder = -4; aloft.add(m); return m; })();
/* Bare rock where the trees give up */
const rocks = (() => { const g = new T.IcosahedronGeometry(1, 1), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = .74 + .34 * crag(x * 3.1 + z, y * 2.7) + .1 * Math.sin(x * 7 + y * 5); a.setXYZ(i, x * k, y * k * .72, z * k); } g.computeVertexNormals(); seed = 4242;
  const at = []; while (at.length < 120) { const z = rr(TOP - 9, TOP + 33), s = R() < .5 ? -1 : 1, d = 1.25 + Math.pow(R(), 1.5) * 11, big = R() < .16; at.push([pathX(z) + s * (big ? d + 1.4 : d), z, R() * 6.3, big ? rr(.5, 1.15) : rr(.08, .36), rr(-1, 1)]); }
  if (things.length) { const L = lampAt(view); at.forEach(t => { if (Math.hypot(t[0] - L.x, t[1] - L.z) < 7) t[3] = Math.min(t[3], .09); }); }      // keep the ground clear around the bag
  const m = plant(g, new T.MeshStandardMaterial({color: 0x59616a, roughness: .95, flatShading: true, bumpMap: dirt, bumpScale: 1.5}), at, .5, scene); m.visible = false; return m; })();
/* One small, plain flag */
const flag = new T.Group(), cloth = new T.PlaneGeometry(.62, .36, 10, 3).translate(.31, 0, 0); { const pole = new T.Mesh(new T.CylinderGeometry(.018, .024, 2.5, 6).translate(0, 1.0, 0), bark), c = new T.Mesh(cloth, new T.MeshStandardMaterial({color: 0xe6edf3, emissive: 0x38444f, side: T.DoubleSide, roughness: .9})); c.position.y = 2.03; flag.add(pole, c);
  scene.add(flag); cloth.userData.rest = cloth.attributes.position.array.slice(); }
function heavens(t, q, up, light) {
  flag.visible = rocks.visible = q > view - 1.1; groundM.bumpScale = 2.5 - 1.5 * ss(q, view - .75, view - .4); if (flag.visible) { const a = cloth.attributes.position, b = cloth.userData.rest; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setZ(i, Math.sin(x * 9 - t * 3.2) * .085 * x / .62); a.setY(i, b[i * 3 + 1] - x * x * .12 + Math.sin(x * 7 - t * 2.6) * .02 * x); } a.needsUpdate = true; }
  aloft.visible = up > .002; if (!aloft.visible) return;
  sea.position.x = ridges[0].position.x = eye.x; const cx = pathX(TOP); for (const r of ridges) { r.position.set(cx, SEA, TOP); r.material.uniforms.a.value = up; } sea.position.set(cx, SEA, TOP); stars.position.set(cx, SEA, TOP);
  const high = camHeight(q) - SEA; sea.material.uniforms.a.value = up * ss(high, .6, 4.5);
  stars.material.uniforms.a.value = up * (1 - ss(light, .1, .5));
}
const camHeight = q => { const z = camZ(Math.min(last, Math.max(0, q))); return land(pathX(z), z) + 1.62; };
/* A point on the screen (-1 to 1 each way), so far from where we stand at stop j */
const place = (x, y, far, out) => out.set(x * far * tanV() * cam.aspect, y * far * tanV(), -far).applyMatrix4(cam.matrixWorld);
const standAt = q => { pose(q); cam.position.copy(eye); cam.lookAt(look); cam.updateMatrixWorld(); };

/* Printed photos. On the way up they hang by string from the lantern post, in its light: career photos straight, trips tilted
   and stamped. Pictures load only when we are near, and are let go behind us. */
const cards = [], twine = new T.MeshBasicMaterial({color: 0x6b5a44}), WARM = {value: 1};
for (const h of hung) {
  h.rack = new T.Group(); h.rack.visible = false; scene.add(h.rack); h.lamp = {value: V()};
  { h.bar = new T.Mesh(new T.CylinderGeometry(.017, .023, 1, 6).rotateZ(Math.PI / 2), bark); h.rack.add(h.bar); }
  const many = pairs.includes(h.stop) && h.photos.length > 1 ? 1 : 2;          // between two texts there is only room for one good-sized print
  h.photos.slice(0, many).forEach(({name}, i) => {
    const srcs = h.photos.filter((_, k) => k % many === i).map(p => p.src);          // a third and fourth photo are on the back of the first two
    const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({transparent: true, side: T.DoubleSide, uniforms: {map: {value: null}, a: {value: 0}, lamp: h.lamp, burn: WARM, sun: dawn, wet, near: {value: 0}},
      vertexShader: 'varying vec2 v;varying vec3 w;void main(){v=uv;w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `uniform sampler2D map;uniform vec3 lamp;uniform float a,burn,sun,wet,near;varying vec2 v;varying vec3 w;void main(){float d=distance(w,lamp);
        vec3 l=mix(vec3(.50,.54,.60),vec3(1.,.90,.80),smoothstep(.2,.8,sun))+vec3(.62,.44,.24)*burn/(1.+1.6*d*d);gl_FragColor=vec4(texture2D(map,v).rgb*mix(min(l,vec3(1.06,1.,.95)),vec3(1.),near),a*texture2D(map,v).a);}`}));
    m.renderOrder = 8 + i; m.visible = false; const holder = new T.Group(); holder.add(m); h.rack.add(holder);
    const strings = h.bar ? [-1, 1].map(() => { const o = new T.Mesh(new T.CylinderGeometry(.0032, .0032, 1, 4), twine); h.rack.add(o); return o; }) : [];
    cards.push({t: h, i, srcs, tex: [], k: 0, turn: 0, name, m, holder, strings, state: ''});
  });
}
/* A print: paper, picture, and for a trip a stamp and postmark */
function print(w, h, draw, {stamp} = {}) {
  const b = Math.round(Math.sqrt(w * h) * .045);
  return canvasTex(w + b * 2, h + b * 2, (g, W, H) => {
    g.fillStyle = '#efe6d6'; g.fillRect(0, 0, W, H); g.save(); g.translate(b, b); g.beginPath(); g.rect(0, 0, w, h); g.clip(); draw(g, w, h); g.restore();
    g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f8eedf'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';          // lantern light
    if (stamp) { const s = b * 4.6, sw = s * .82, x = W - sw - b * .35, y = b * .35, tooth = s / 11, ink = (a, n) => { g.strokeStyle = `rgba(24,30,48,${a})`; g.lineWidth = n; };
      g.save(); g.translate(x + sw / 2, y + s / 2); g.rotate(.045); g.translate(-sw / 2, -s / 2); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = b * .3; g.fillStyle = '#f6efe0'; g.beginPath(); g.rect(0, 0, sw, s);
      for (let i = 0; i < 11; i++) for (const X of [0, sw]) { g.moveTo(X + tooth * .32, (i + .5) * tooth); g.arc(X, (i + .5) * tooth, tooth * .32, 0, 7, true); } for (let i = 0; i < 9; i++) for (const Y of [0, s]) { g.moveTo((i + .5) * sw / 9 + tooth * .32, Y); g.arc((i + .5) * sw / 9, Y, tooth * .32, 0, 7, true); } g.fill('evenodd'); g.shadowColor = 'transparent';
      const m = s * .1; g.fillStyle = '#8c3f2b'; g.fillRect(m, m, sw - 2 * m, s - 2 * m); g.strokeStyle = 'rgba(246,239,224,.28)'; g.lineWidth = Math.max(1, s * .008); for (let v = m * 1.6; v < s - m * 1.6; v += s * .035) { g.beginPath(); g.moveTo(m * 1.6, v); g.lineTo(sw - m * 1.6, v); g.stroke(); }
      g.fillStyle = '#8c3f2b'; g.fillRect(m, s * .4, sw - 2 * m, s * .2); g.fillStyle = '#f6efe0'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = s * .15; do g.font = `500 ${px}px Jost,sans-serif`; while (g.measureText(stamp.toUpperCase()).width > sw - 2.8 * m && --px > 6); g.fillText(stamp.toUpperCase(), sw / 2, s * .505); g.restore();
      const cx = x - s * .12, cy = y + s * .72, rad = s * .36; ink(.62, s * .016); for (const q of [1, .68]) { g.beginPath(); g.arc(cx, cy, rad * q, 0, 7); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); for (let u = 0; u <= 1; u += .05) g.lineTo(cx + rad + u * s * .62, cy - rad * .55 + i * rad * .36 + Math.sin(u * 14) * s * .018); g.stroke(); } }
    for (const e of [[0, 0, W, 3], [0, H - 3, W, 3], [0, 0, 3, H], [W - 3, 0, 3, H]]) g.clearRect(...e);          // a clear rim, so a tilted edge is drawn smooth
  });
}
const stamped = c => c.t.trip && !c.i && c.name;
function blank(c, note) { return print(620, 440, (g, w, h) => { g.fillStyle = '#14263f'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a9c3d6'; g.lineWidth = 3; g.setLineDash([14, 11]); g.strokeRect(22, 22, w - 44, h - 44);
  g.fillStyle = '#f1f5f8'; g.textAlign = 'center'; g.textBaseline = 'middle'; const s = note ? 'Photo missing' : 'Photo: ' + c.name; let px = 50; do g.font = `400 ${px}px Fraunces,Georgia,serif`; while (g.measureText(s).width > w - 90 && --px > 18); g.fillText(s, w / 2, h / 2 - (note ? 18 : 0));
  if (note) { g.fillStyle = '#ffb0a0'; g.font = '400 26px Jost,sans-serif'; g.fillText(note, w / 2, h / 2 + 36); } }, {stamp: stamped(c)}); }
const loader = new T.ImageLoader(), preview = /[?&]preview\b/.test(location.search);
function mount(c, tex, k) { tex.colorSpace = T.NoColorSpace; tex.needsUpdate = true; c.tex[k] = tex; if (k === c.k || c.state !== 'here') face(c, k); }
function face(c, k) { c.k = k; c.m.material.uniforms.map.value = c.tex[k]; c.ratio = c.tex[k].image.width / c.tex[k].image.height; c.state = 'here'; hang(c.t); }
/* The forest draws itself with fewer pixels on slower devices, which would blur the photos. So while we stand still, the print itself is laid over
   its place in the forest, as sharp as the screen can show it. */
const flat = document.createElement('div'); flat.id = 'prints'; flat.setAttribute('aria-hidden', 'true'); canvas.after(flat);
const corners = [[-.5, .5], [.5, .5], [.5, -.5], [-.5, -.5]], corner = V(), spots4 = (c, view) => corners.map(([x, y]) => { corner.set(x, y, 0).applyMatrix4(c.m.matrixWorld).project(view); return {x: (corner.x + 1) / 2 * innerWidth, y: (1 - corner.y) / 2 * innerHeight}; });
/* The print at exactly the size it is shown, shrunk with care. Shrinking it afresh in every frame makes fine details flicker. */
function sized(c) {
  const src = c.tex[c.k].image, key = [c.k, innerWidth, innerHeight, devicePixelRatio, c.wide.toFixed(3)].join(); if (c.sized?.key === key && c.sized.src === src) return c.sized.paper;
  const turn = c.m.scale.x; c.m.scale.x = c.wide; c.m.updateWorldMatrix(true, false); glance(c.t.stop); const q = spots4(c, probe), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); c.m.scale.x = turn;
  const k = Math.min(1, Math.max(far(q[0], q[1]) / src.width, far(q[1], q[2]) / src.height) * devicePixelRatio), paper = document.createElement('canvas'); paper.width = Math.round(src.width * k); paper.height = Math.round(src.height * k);
  const g = paper.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, paper.width, paper.height); c.sized = {key, src, paper}; return paper;
}
/* still: 0 as we arrive, when the print moves with the forest, to 1 when we stand there. Then it doesn't move at all, though the forest goes on breathing. */
function lay(c, on, q, still) {
  const paper = on ? sized(c) : null;
  if (c.paper !== paper) { c.paper?.remove(); c.paper = paper; if (paper) flat.append(paper); }
  c.m.visible = !on && c.state === 'here'; if (!on) return;
  c.m.updateWorldMatrix(true, false); glance(q); const now = spots4(c, cam), calm = spots4(c, probe), t = onto(calm.map((p, n) => ({x: now[n].x + (p.x - now[n].x) * still, y: now[n].y + (p.y - now[n].y) * still})), paper.width, paper.height);
  if (c.laid !== t || c.on !== paper) { paper.style.zIndex = c.i; paper.style.transform = t; c.laid = t; c.on = paper; }
}
function fetchNear(q) { for (const c of cards) { const d = Math.abs(q - c.t.stop);
  if (d < 2.2 && !c.state) { c.state = 'coming'; c.srcs.forEach((src, k) => { if (!src) mount(c, blank(c), k);
    else loader.load(src, im => { if (!c.state || c.tex[k]) return; const s = Math.min(1, 1024 / Math.max(im.width, im.height)); mount(c, print(Math.round(im.width * s), Math.round(im.height * s), (g, w, h) => g.drawImage(im, 0, 0, w, h), {stamp: stamped(c)}), k); }, undefined, () => { if (preview) mount(c, blank(c, src), k); }); }); }
  else if (d > 3.5 && c.state === 'here') { lay(c, false); c.tex.forEach(x => x?.dispose()); c.tex = []; c.sized = null; c.k = c.turn = 0; c.m.material.uniforms.map.value = null; c.state = ''; } } }
/* Every two seconds, from the moment we reach the stop, a print with another photo on its back turns round to show it.
   This runs on real time: the forest's own clock falls behind when a device is busy, which made the first wait drag. */
const TURN = .6, STAY = 1.4;
function turned(c, q) {
  const t = performance.now() / 1000;
  if (c.srcs.length < 2 || Math.abs(q - c.t.stop) > .06) { c.next = 0; c.turn = 0; return 0; }
  c.next ||= t + STAY + TURN + c.i * .3; if (t < c.next) return 0;
  const a = (t - c.next) / TURN, k = (c.k + 1) % c.srcs.length;
  if (!c.turn) { if (!c.tex[k]) { c.next = t + .1; return 0; } if (a >= .5) { c.turn = 1; face(c, k); } }          // edge on: the moment to change
  if (a >= 1) { c.turn = 0; c.next += STAY + TURN; if (c.next < t) c.next = t + STAY; return 0; }
  const e = a * a * (3 - 2 * a) * Math.PI; return c.turn ? e - Math.PI : e;
}
/* Put a stop's photos where they belong. Tall or wide, every photo gets the same amount of paper. */
function hang(h) {
  const mine = cards.filter(c => c.t === h), n = mine.length, s = side(h.stop) < 0 ? 1 : -1, tall = cam.aspect < 1, clip = r => Math.min(1.7, Math.max(.6, r));
  const z = lampZ(h.stop), px = pathX(z) + side(h.stop), y = land(px, z), at = stand[h.stop];
  h.rack.position.set(px, y, z + .06); h.rack.rotation.y = Math.atan2(pathX(at) - px, at - z) * .8; h.rack.updateMatrixWorld(); lampAt(h.stop, h.lamp.value);
  /* The biggest that fits between the words, the edge of the screen and the buttons. It moves aside from the post if it has to. */
  const GAPS = .10, top = HOOK, [l, r, b] = h.free || [.05, .95, .85]; glance(h.stop);
  const shape = mine.map(c => clip(c.ratio || 1.39)), high = shape.map(a => Math.min(n > 1 ? 1.0 : 1.3, (n > 1 ? 1.34 : 1.55) / a)), wide = shape.reduce((a, q, i) => a + q * high[i], 0) + (n - 1) * GAPS;
  const xAt = v => seenBy(h.rack, v, top - .5).x, yAt = v => seenBy(h.rack, 0, v).y, per = xAt(.5) - xAt(-.5), room = (r - l) / per, tallest = Math.max(...high);
  let deep = top - .05; while (deep > .3 && yAt(top - deep) > b) deep -= .02;
  const f = Math.min(1, room / wide, deep / tallest), all = wide * f, left = (l - xAt(0)) / per + all / 2, right = (r - xAt(0)) / per - all / 2, mid = Math.min(right, Math.max(left, .28 * s));
  h.bar.scale.x = Math.max(all * .94, .8); h.bar.position.set(mid, HOOK + .07, 0); h.bar.rotation.z = .012 * s; let x = mid - all / 2;
  mine.forEach((c, i) => {
    const hh = high[i] * f, w = hh * shape[i], cx = x + w / 2, tilt = h.trip ? (i ? -.05 : .04) : 0; c.wide = w; c.m.scale.set(w, hh, 1); c.m.position.set(0, -hh / 2, 0); c.holder.position.set(cx, top, .05 + .02 * i); c.holder.rotation.z = tilt;
    c.strings.forEach((o, e) => { const X = cx + (e ? 1 : -1) * w * .36, y0 = top + Math.sin(tilt) * (e ? 1 : -1) * w * .36 - .012, y1 = HOOK + .07; o.scale.y = Math.max(.01, y1 - y0); o.position.set(X, (y0 + y1) / 2, .045); });
    x += w + GAPS;
  });
}
/* Where a point beside a lantern post would be on the screen (0 to 1 each way) as we stand at a stop */
const probe = new T.PerspectiveCamera(), dot = V();
function glance(q) { pose(q); probe.fov = lens; probe.aspect = cam.aspect; probe.position.copy(eye); probe.lookAt(look); probe.updateMatrixWorld(); probe.updateProjectionMatrix(); }
function seenBy(o, x, y) { dot.set(x, y, .07).applyMatrix4(o.matrixWorld).project(probe); return {x: (dot.x + 1) / 2, y: (1 - dot.y) / 2}; }
function arrange() {
  cam.fov = wideLens(); cam.clearViewOffset(); cam.updateProjectionMatrix(); den?.arrange(cam.aspect);
  hung.forEach(hang);
  /* the flag stands by the sunrise, clear of the words */
  standAt(view); const tall = cam.aspect < 1; place(tall ? .74 : -.93, 0, tall ? 7 : 6.4, flag.position); flag.position.y = land(flag.position.x, flag.position.z); flag.rotation.y = -EAST + .3;
  if (things.length) { const z = lampZ(0) - (tall ? 2.6 : 1), x = pathX(lampZ(0)) + side(0) - (tall ? 1.52 : 1.25); empty.position.set(x, land(x, z), z); empty.rotation.y = -.35; }
}
/* How far the dawn has come. By the bag it is night again, and the lantern does the work. */
const day = j => j === view ? .8 : .03;
const dayAt = q => { const k = Math.min(last - 1, Math.floor(q)); return day(k) + (day(k + 1) - day(k)) * ss(q - k, .05, k === view ? .6 : .95); };
let scrolled = 0;
/* The lantern's flame: 0 is out, as on the home page, 1 is lit, and for a moment more than 1 as it bursts into light.
   On the home page we also look a little to one side, so the lantern hangs clear: between the words and the photo, or on a phone beside my name or beside the photo. */
let wick = 1; const ASIDE = {wide: [-.39, 0], tall: [.30, -.085], small: [-.20, .25]}, up1 = V(0, 1, 0);
function frame(t, q, sx, sy, sky = {wet: 0, fall: 0}) {
  const w = sky.wet, up = ss(q, view - .5, view - .06), light = q <= view ? .07 * up + .73 * ss(q, view - .34, view) : dayAt(q);
  wet.value = w; open.value = up; dawn.value = light;
  scene.fog.density = (DRY + WETTER * w) * (1 - .66 * up); scene.fog.color.setRGB(up, light, 0, T.SRGBColorSpace);      // the mist shader reads these two numbers
  heavens(t, q, up, light);
  rain.visible = sky.fall > .002; rain.material.uniforms.fall.value = sky.fall;
  dusk.intensity = 1.05 - .55 * w + .75 * light; dusk.color.setHex(0x86a9cc).lerp(warm, light * .75);
  const sun = ss(light, .25, 1); moon.intensity = (1.7 - 1.6 * w) * (1 - ss(light, .07, .3)) + 2.1 * sun; moon.color.setHex(sun ? 0xffb987 : 0xbcd8f0);
  if (sun) moon.position.set(60, 9, -16); else moon.position.set(6, 24, -44);
  groundM.roughness = .82 - .24 * w; groundM.color.setScalar(1 - .5 * w);      // wet earth: darker, and it holds a little shine
  time.value = t; q = Math.min(last, Math.max(0, q));
  const k = Math.min(last - 1, Math.floor(q)), f = q - k, z = camZ(q), bob = (k >= view ? 0 : 1) * Math.sin(f * Math.PI * 9) * .035 * Math.sin(Math.PI * f);
  turning = q > view - .5; grow(z); drift(z); dust.material.uniforms.z.value = z;
  pose(q); eye.y += bob;
  const sway = 1 - .93 * close; eye.x += (sx * .28 + Math.sin(t * .4) * .03) * sway; eye.y += (-sy * .12 + Math.sin(t * .55) * .025) * sway;
  cam.position.copy(eye); cam.lookAt(look); if (Math.abs(cam.fov - lens) > .001) { cam.fov = lens; cam.updateProjectionMatrix(); }
  if (!wick) { const [turn, tilt] = ASIDE[cam.aspect >= 1 ? 'wide' : innerHeight > 700 ? 'tall' : 'small']; cam.rotateX(tilt); cam.rotateOnWorldAxis(up1, turn); cam.updateMatrixWorld(); }
  if (scrolled && q > view) cam.setViewOffset(innerWidth, innerHeight, 0, scrolled, innerWidth, innerHeight); else if (cam.view?.enabled) cam.clearViewOffset();      // a long bag stop on a phone scrolls, and its things scroll with it

  const kk = Math.min(k, view - 1), ff = k > kk ? 1 : f, lit = ss(ff, .45, .96), fl = 1 + .07 * Math.sin(t * 9.1) + .05 * Math.sin(t * 14.7 + 1) + .04 * Math.sin(t * 3.3);
  const gutter = Math.max(0, Math.sin(t * 1.7) * Math.sin(t * .53 + 1)), burn = (1 - w * (.56 + .16 * gutter)) * (1 - .55 * light) * wick, alight = Math.min(1, wick);   // in the rain it burns low, never below about a quarter
  for (const l of lanterns) l.want = false;
  for (let j = kk; j <= Math.min(view, kk + 3); j++) {
    const pool = side(j) < 0 ? [0, 2] : [1, 3], l = lanterns[j === view ? 4 : pool[(j >> 1) % 2]], v = j <= kk ? 1 : j === kk + 1 ? .22 + .78 * lit : .2;
    if (l.j !== j) { l.j = j; const lz = lampZ(j), x = pathX(lz) + side(j); l.g.position.set(x, land(x, lz), lz); }
    const dist = z - lampZ(j), far = (1 - ss(dist, 42, 60)) * (1 - .92 * w * ss(dist, 8, 20)); l.want = far > 0;
    l.halo.scale.setScalar((1.5 + 2.3 * v * burn) * (.96 + .04 * fl)); l.halo.material.opacity = Math.min(1, .7 + .3 * v) * far * (.35 + .65 * burn) * alight; l.glass.material.opacity = (.45 + .35 * v) * far * (.4 + .6 * burn) * (.12 + .88 * alight); l.flame.material.opacity = far * alight; l.L.rotation.z = Math.sin(t * .9 + j) * .035;
  }
  for (const l of lanterns) l.g.visible = l.want;
  /* Light one is the lantern we are walking to; light two fades out behind us, then picks up the next one on */
  const leaving = 1 - ss(ff, .3, .68), passing = ff < .7;
  lampAt(kk + 1, here); lampAt(passing ? kk : Math.min(view, kk + 2), there);
  lights[0].position.copy(here); lights[0].intensity = 15 * (.22 + .78 * lit) * fl * burn * (1 - .72 * close);
  lights[1].position.copy(there); lights[1].intensity = passing ? 15 * leaving * fl * burn : kk + 2 <= view ? 15 * .2 * ss(ff, .7, 1) * fl : 0;
  const pu = puffs.material.uniforms; pu.warm.value = (.12 + .75 * lit) * fl * burn; pu.warm2.value = passing ? .87 * leaving * fl * burn : 0;

  for (const b of beams) { const n = Math.max(0, Math.ceil((b.userData.z - z + 5) / 39)), bz = b.userData.z - 39 * n, d = z - bz; b.position.set(b.userData.x + pathX(bz), 6.5 - bz * .012, bz); b.material.opacity = (.075 + .035 * Math.sin(t * .25 + b.userData.k * 1.7)) * ss(d, 5, 9) * (1 - ss(d, 36, 43)) * (1 - w) * (1 - up); }
  fetchNear(q);
  WARM.value = fl * burn; empty.visible = !!wick && q < 1.2 && empty.children.length > 0;
  for (const h of hung) h.rack.visible = !!wick && q - h.stop < .9 && h.stop - q < 1.6 && !(h.box.classList.contains('inline'));
  for (const c of cards) {
    c.m.visible = c.state === 'here'; if (!c.m.visible || !c.t.rack.visible) { lay(c, false); continue; }
    const off = Math.abs(q - c.t.stop); c.m.material.uniforms.near.value = 1 - ss(off, .06, .5);
    const d = c.t.rack.position.distanceTo(cam.position); c.m.material.uniforms.a.value = 1 - ss(d, 12, 20);
    const still = 1 - ss(off, 0, .05), wind = 1 - still;
    { const go = turned(c, q); c.m.rotation.set(Math.sin(t * .8 + c.i * 2 + c.t.stop) * .025 * wind, Math.sin(t * .5 + c.i * 3) * .04 * wind, 0); c.m.scale.x = c.wide * Math.max(.004, Math.abs(Math.cos(go))); }      // a breath of wind
    lay(c, off < .05, q, still);
  }
  gl.render(scene, cam);
  if (den && q > view - 1.1) { den.frame(q, t, fl * burn, light); den.draw(cam, close); }      // the bag has its own lights and shadows
}
function size() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(dpr); gl.setSize(w, h, false); cam.aspect = w / h; for (const l of lanterns) l.j = -1; for (const m of [dust, stars]) m.material.uniforms.h.value = h * dpr; arrange(); }
size(); addEventListener('resize', size);

/* Slower devices get a softer picture instead of a jerky one: fewer pixels first, then thinner grass, then fewer trees */
let slow = 0, seen = 0, step = 0;
const thin = n => { turf = n; rain.geometry.instanceCount = Math.min(rain.geometry.instanceCount, n); for (const m of [first.children.at(-1), ...rings[2].slots.map(s => s.all[0])]) m.count = Math.min(m.count, n * (m.parent === first ? 1.7 : 1) | 0); };
if (modest) thin(900);
function pace(ms) {
  if (ms > 400 || things.length && !den && !lost) return; seen += ms;      // making the bag is extra work, not a sign of a slow device
  slow = slow ? slow * .92 + ms * .08 : ms;
  if (slow < 23 || seen < 900) return;
  if (dpr > .8) { dpr = Math.max(.8, dpr * .78); size(); } else if (!step++) thin(700); else if (step === 2) wood = 26; else if (step === 3 && dpr > .6) { dpr = .6; size(); }
  slow = 0; seen = 0;
}
gl.compile(scene, cam);
const packed = things.length ? pack() : Promise.resolve(); packed.catch(err => { lost = true; started(); console.warn('The bag could not be made, so its words are shown without it.', err); });
if (things.length) await (begin > view - 3 ? packed.catch(() => {}) : begin < 1 ? unpacked : 0);
const point = new T.Vector3(), seenAt = (o, v) => { point.copy(v).applyMatrix4(o.matrixWorld).project(cam); return {x: (point.x + 1) / 2 * innerWidth, y: (1 - point.y) / 2 * innerHeight}; };
return {frame, pace, arrange, packed, seenAt, get den() { return den; }, get ready() { return !things.length || !!den || lost; }, set scroll(v) { scrolled = v; }, set lamp(v) { wick = v; },
  flame() { glance(0); lampAt(0, dot).project(probe); return [(dot.x + 1) / 2 * innerWidth, (1 - dot.y) / 2 * innerHeight]; }, hold: false, settle(q) { const z = camZ(q); turning = q > view - .5; grow(z, true); drift(z); fetchNear(q); }, info: gl.info};
}
