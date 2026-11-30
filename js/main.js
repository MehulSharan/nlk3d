/* Nobody Leaves KL - three.js interactive 3D mock-up
 * Scene data comes from js/data.js (generated from event_data.json - the same
 * single source of truth that drives the 2D plan and the procurement list).
 * Plan coordinates: x 0..20.5 (west->east), y 0..40 (south->north).
 * Three.js: x = plan x (centred), z = -plan y (centred), y = up.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const DATA = window.EVENT_DATA;
const P = DATA.palette;
const INK = P['Ink Noir'], CREAM = P['Ledger Cream'], GOLD = P['Gold Foil'],
      OXBLOOD = P['Oxblood'], TEAL = P['Tideline Teal'], SLATE = P['Slate'];

/* plan -> three helpers (hall 20.5 x 40, centred) */
const X = v => v - 10.25;
const Z = v => -(v - 20.0);
const HX = v => X(v), HZ = v => Z(v);

/* ---------------------------------------------------------------- renderer */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
scene.background = new THREE.Color(INK);
scene.fog = new THREE.Fog(INK, 42, 110);

const camera = new THREE.PerspectiveCamera(
  46, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(...DATA.presets.overview.pos);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495;
controls.minDistance = 2.5;
controls.maxDistance = 85;
controls.target.set(...DATA.presets.overview.look);

/* ------------------------------------------------------------------ lights */
scene.add(new THREE.HemisphereLight(CREAM, INK, 0.5));
scene.add(new THREE.AmbientLight(0xfff4e0, 0.16));

const sun = new THREE.DirectionalLight(0xfff2d9, 1.05);
sun.position.set(24, 30, 18);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
sun.shadow.camera.top = 32;  sun.shadow.camera.bottom = -32;
sun.shadow.camera.far = 90;
sun.shadow.bias = -0.0004;
scene.add(sun);

function spot(x, y, z, target, intensity, color = 0xffe6b3, angle = 0.5) {
  const s = new THREE.SpotLight(color, intensity, 0, angle, 0.45, 1.4);
  s.position.set(x, y, z);
  s.target.position.set(target[0], target[1], target[2]);
  scene.add(s, s.target);
  return s;
}
spot(X(9.5), 6.4, Z(35.5), [X(9.5), 0.6, Z(38.2)], 140);     // stage key
spot(X(12.5), 6.2, Z(36.0), [X(9.5), 0.6, Z(38.4)], 90);      // stage fill
spot(X(17.2), 4.6, Z(33.6), [X(17.2), 0.8, Z(36.1)], 90, 0xffd9a0); // signing
spot(X(18.6), 4.4, Z(29.5), [X(19.2), 1.4, Z(32.4)], 70, 0xfff6e8); // photo
function point(x, y, z, i, color = 0xffd9a0) {
  const l = new THREE.PointLight(color, i, 9, 1.6);
  l.position.set(x, y, z); scene.add(l); return l;
}
point(X(2.6), 3.4, Z(13.0), 26);   // sales
point(X(3.0), 3.4, Z(21.0), 22);
point(X(2.6), 3.2, Z(30.2), 26, 0xffe7c4); // cafe
point(X(10.4), 3.2, Z(17.6), 18);  // mingling
point(X(15.0), 3.4, Z(6.0), 20, 0xfff0d8); // registration

/* ------------------------------------------------------- shared materials */
const M = {
  ink: new THREE.MeshStandardMaterial({ color: INK, roughness: 0.85 }),
  inkSoft: new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: 0.9 }),
  cream: new THREE.MeshStandardMaterial({ color: 0xEDE6D3, roughness: 0.85 }),
  gold: new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.45, metalness: 0.35 }),
  oxblood: new THREE.MeshStandardMaterial({ color: OXBLOOD, roughness: 0.8 }),
  teal: new THREE.MeshStandardMaterial({ color: TEAL, roughness: 0.75 }),
  slate: new THREE.MeshStandardMaterial({ color: SLATE, roughness: 0.8 }),
  darkTeal: new THREE.MeshStandardMaterial({ color: 0x244f4b, roughness: 0.8 }),
  white: new THREE.MeshStandardMaterial({ color: 0xE8E6DF, roughness: 0.7 }),
};

function box(w, h, d, mat, x, y, z, ry = 0, cast = false, recv = false) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = cast; m.receiveShadow = recv;
  scene.add(m); return m;
}
function cyl(rT, rB, h, mat, x, y, z, seg = 20) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, h, seg), mat);
  m.position.set(x, y, z); scene.add(m); return m;
}

/* -------------------------------------------------------- canvas textures */
function makeCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const SERIF = '"Playfair Display", Georgia, serif';
const SANS = '"Inter", system-ui, sans-serif';

/* LED screen (venue-included) */
const ledTex = makeCanvas(2048, 920, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0c1118'); g.addColorStop(0.55, '#131A22');
  g.addColorStop(1, '#1c2530');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 10;
  ctx.strokeRect(28, 28, w - 56, h - 56);
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = `900 190px ${SERIF}`;
  ctx.fillText('NOBODY LEAVES KL', w / 2, 390);
  ctx.fillStyle = GOLD;
  ctx.font = `italic 600 74px ${SERIF}`;
  ctx.fillText('an Imogen Hale-Tan weekend', w / 2, 505);
  ctx.strokeStyle = 'rgba(201,162,39,0.6)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(w / 2 - 420, 560); ctx.lineTo(w / 2 + 420, 560);
  ctx.stroke();
  ctx.fillStyle = '#d8d3c6';
  ctx.font = `600 58px ${SANS}`;
  ctx.fillText('TWO-DAY SIGNING & MEET-AND-GREET', w / 2, 650);
  ctx.fillStyle = GOLD;
  ctx.font = `600 46px ${SANS}`;
  ctx.fillText('REXKL, KUALA LUMPUR', w / 2, 730);
});

/* Signing backdrop */
const signBackTex = makeCanvas(2048, 1180, (ctx, w, h) => {
  ctx.fillStyle = OXBLOOD; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 14;
  ctx.strokeRect(40, 40, w - 80, h - 80);
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = `900 240px ${SERIF}`;
  ctx.fillText('Nobody Leaves KL', w / 2, 480);
  ctx.font = `italic 600 92px ${SERIF}`;
  ctx.fillStyle = GOLD;
  ctx.fillText('Imogen Hale-Tan', w / 2, 640);
  ctx.strokeStyle = 'rgba(242,234,216,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w / 2 - 480, 730); ctx.lineTo(w / 2 + 480, 730);
  ctx.stroke();
  ctx.fillStyle = '#e6ddc9';
  ctx.font = `600 54px ${SANS}`;
  ctx.fillText('THE DI NADIA KARIM MYSTERIES  \u2022  5 BOOKS', w / 2, 820);
});

/* Photo step-and-repeat wall */
const photoTex = makeCanvas(1024, 900, (ctx, w, h) => {
  ctx.fillStyle = '#F2EAD8'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = OXBLOOD;
  ctx.font = `700 54px ${SERIF}`;
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 2; col++) {
      const x = 130 + col * 500 + (row % 2) * 90;
      const y = 100 + row * 170;
      ctx.textAlign = 'center';
      ctx.fillText('Nobody Leaves KL', x, y);
      ctx.fillStyle = GOLD;
      ctx.font = `600 34px ${SANS}`;
      ctx.fillText('IMOGEN HALE-TAN', x, y + 44);
      ctx.fillStyle = OXBLOOD;
      ctx.font = `700 54px ${SERIF}`;
    }
  }
});

/* 'Corridor of Clues' quote wall - facts from the author profile */
const quoteTex = makeCanvas(2048, 384, (ctx, w, h) => {
  ctx.fillStyle = '#F2EAD8'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = OXBLOOD;
  ctx.font = `italic 700 88px ${SERIF}`;
  ctx.fillText('\u201cThe final line of every book is a number, a date or a name.\u201d', w / 2, 130);
  ctx.fillStyle = INK;
  ctx.font = `600 52px ${SANS}`;
  ctx.fillText('the Last Page Rule', w / 2, 215);
  ctx.fillStyle = GOLD;
  ctx.font = `700 46px ${SANS}`;
  ctx.fillText('THE QUIET LEDGER 2017 \u00b7 SALT UNDER THE FLOORBOARDS 2019 \u00b7 WHAT THE TIDE KEEPS 2020', w / 2, 300);
  ctx.fillText('THE NINTH ALIBI 2022 \u00b7 NOBODY LEAVES PENANG 2024', w / 2, 360);
});

/* 'now serving' displays */
const nowTex = makeCanvas(1024, 640, (ctx, w, h) => {
  ctx.fillStyle = INK; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 12;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8d3c6';
  ctx.font = `700 86px ${SANS}`;
  ctx.fillText('NOW SIGNING', w / 2, 210);
  ctx.fillStyle = GOLD;
  ctx.font = `900 250px ${SERIF}`;
  ctx.fillText('\u2116 087', w / 2, 480);
});

/* table skirt / registration band */
const skirtTex = makeCanvas(2048, 256, (ctx, w, h) => {
  ctx.fillStyle = OXBLOOD; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = GOLD; ctx.textAlign = 'center';
  ctx.font = `700 96px ${SERIF}`;
  for (let x = 260; x < w; x += 512) ctx.fillText('Nobody Leaves KL', x, 165);
});

/* ------------------------------------------------------------------- floor */
const floor = new THREE.Mesh(
  new THREE.BoxGeometry(24, 0.4, 44),
  new THREE.MeshStandardMaterial({ color: 0x39424e, roughness: 0.95 }));
floor.position.y = -0.2;
floor.receiveShadow = true;
scene.add(floor);

/* zone carpets (the colour families from the 2D plan) */
for (const z of DATA.zones) {
  const c = new THREE.Mesh(
    new THREE.BoxGeometry(z.w, 0.03, z.d),
    new THREE.MeshStandardMaterial({ color: z.fill, roughness: 0.95 }));
  c.position.set(z.x, 0.015, z.z);
  c.receiveShadow = true;
  scene.add(c);
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(z.w, 0.05, z.d)),
    new THREE.LineBasicMaterial({ color: z.border }));
  frame.position.set(z.x, 0.026, z.z);
  scene.add(frame);
}

/* inlay grid - 5 m structural grid like the plan */
const grid = new THREE.GridHelper(40, 8, 0x5B6570, 0x5B6570);
grid.material.transparent = true;
grid.material.opacity = 0.12;
grid.position.y = 0.012;
scene.add(grid);

/* ------------------------------------------------------------------- walls */
const WALL_H = 6.4, WALL_T = 0.3;
const wallMat = new THREE.MeshStandardMaterial({
  color: 0x1a222c, roughness: 0.95, side: THREE.DoubleSide });
function wall(w, d, x, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, WALL_H, d), wallMat);
  m.position.set(x, WALL_H / 2, z);
  m.receiveShadow = true;
  scene.add(m); return m;
}
wall(21.1, WALL_T, 0, Z(40));            // north (behind LED)
wall(WALL_T, 41.1, X(0), 0);             // west
wall(WALL_T, 41.1, X(20.5), 0);          // east
/* south wall with the door opening (plan x 8.8..11.8) */
wall(X(8.8) - X(-0.3), WALL_T, (X(-0.3) + X(8.8)) / 2, Z(0));
wall(X(20.8) - X(11.8), WALL_T, (X(11.8) + X(20.8)) / 2, Z(0));
box(3.0, WALL_H - 3.3, WALL_T, wallMat, X(10.3), 3.3 + (WALL_H - 3.3) / 2, Z(0));

/* fire exits + green exit signs */
const FE = [
  { w: 'S', x: 15.6 }, { w: 'E', y: 2.1 }, { w: 'E', y: 38.6 }, { w: 'W', y: 33.6 }];
const exitTex = makeCanvas(256, 128, (ctx, w, h) => {
  ctx.fillStyle = '#0f7a3d'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#eafff2'; ctx.textAlign = 'center';
  ctx.font = `900 64px ${SANS}`;
  ctx.fillText('EXIT', w / 2, 86);
});
for (const fe of FE) {
  const t = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5),
    new THREE.MeshBasicMaterial({ map: exitTex }));
  if (fe.w === 'S') { t.position.set(X(fe.x), 3.6, Z(0) + WALL_T / 2 + 0.02); t.rotation.y = Math.PI; }
  if (fe.w === 'E') { t.position.set(X(20.5) - WALL_T / 2 - 0.02, 3.6, Z(fe.y)); t.rotation.y = -Math.PI / 2; }
  if (fe.w === 'W') { t.position.set(X(0) + WALL_T / 2 + 0.02, 3.6, Z(fe.y)); t.rotation.y = Math.PI / 2; }
  scene.add(t);
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 2.2, 1.2),
    new THREE.MeshStandardMaterial({ color: 0x8a2027, roughness: 0.7 }));
  if (fe.w === 'S') door.position.set(X(fe.x), 1.1, Z(0));
  if (fe.w === 'E') { door.position.set(X(20.45), 1.1, Z(fe.y)); door.rotation.y = Math.PI / 2; door.scale.set(1, 1, 1); }
  if (fe.w === 'W') { door.position.set(X(0.05), 1.1, Z(fe.y)); door.rotation.y = Math.PI / 2; }
  scene.add(door);
}

/* -------------------------------------------------------- LED screen wall */
const led = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.05),
  new THREE.MeshBasicMaterial({ map: ledTex }));
led.position.set(X(9.75), 3.55, Z(39.75) + 0.16);
scene.add(led);
/* soft glow strip under the LED */
const glow = new THREE.PointLight(0xf5d98a, 30, 18, 1.6);
glow.position.set(X(9.75), 2.4, Z(37.5));
scene.add(glow);

/* ------------------------------------------------------------------- stage */
box(7.5, 0.62, 2.9, M.ink, X(9.45), 0.31, Z(38.15), 0, false, true);
box(7.5, 0.10, 0.06, M.gold, X(9.45), 0.56, Z(36.72));          // gold trim
/* ADA ramp (wedge) */
{
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(1.0, 0); shape.lineTo(0, 0.62); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 1.2, bevelEnabled: false });
  const ramp = new THREE.Mesh(geo, M.inkSoft);
  ramp.position.set(X(6.95), 0, Z(36.7) + 0.6);
  ramp.rotation.y = -Math.PI / 2;
  scene.add(ramp);
}
function armchair(x, y, z, ry, fabric = 0x7d1c25) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: fabric, roughness: 0.75 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 0.78), mat);
  seat.position.y = 0.42;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.52, 0.14), mat);
  back.position.set(0, 0.72, 0.33);
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.26, 0.78), mat);
  armL.position.set(-0.37, 0.55, 0);
  const armR = armL.clone(); armR.position.x = 0.37;
  for (const m of [seat, back, armL, armR]) { m.castShadow = true; g.add(m); }
  g.position.set(x, y, z); g.rotation.y = ry;
  scene.add(g); return g;
}
armchair(X(8.65), 0.62, Z(38.7), Math.PI);      // author, faces audience
armchair(X(9.95), 0.62, Z(38.7), Math.PI + 0.5); // moderator
cyl(0.2, 0.24, 0.5, M.gold, X(9.3), 0.62 + 0.25, Z(38.7)); // side table
/* truss + stage spots */
box(8.2, 0.18, 0.18, M.slate, X(9.45), 6.0, Z(38.9));
cyl(0.1, 0.14, 1.0, M.slate, X(6.0), 5.4, Z(38.9));
cyl(0.1, 0.14, 1.0, M.slate, X(12.9), 5.4, Z(38.9));

/* --------------------------------------------------------------- signing */
{
  const top = box(5.2, 0.09, 0.72, M.ink, X(17.2), 0.76, Z(36.05));
  top.castShadow = true;
  box(5.0, 0.66, 0.6, M.inkSoft, X(17.2), 0.38, Z(36.05));
  /* branded skirt on the audience side (south face) */
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.62),
    new THREE.MeshStandardMaterial({ map: skirtTex, roughness: 0.85 }));
  skirt.position.set(X(17.2), 0.35, Z(36.05) + 0.31);
  skirt.rotation.y = Math.PI;
  scene.add(skirt);
  armchair(X(17.2), 0, Z(37.15), 0);            // author chair, faces south
  box(0.22, 0.72, 0.72, M.slate, X(14.45), 0.36, Z(36.05));  // support tables
  box(0.22, 0.72, 0.72, M.slate, X(19.95), 0.36, Z(36.05));
  /* books on the table */
  box(0.4, 0.07, 0.3, M.oxblood, X(15.6), 0.84, Z(36.05), 0.25);
  box(0.4, 0.07, 0.3, M.teal, X(16.2), 0.84, Z(36.1), -0.15);
  box(0.4, 0.07, 0.3, M.gold, X(16.8), 0.84, Z(36.0), 0.1);
  /* backdrop */
  const back = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.0),
    new THREE.MeshStandardMaterial({ map: signBackTex, roughness: 0.9 }));
  back.position.set(X(17.2), 1.85, Z(39.8) + 0.15);
  scene.add(back);
}

/* ------------------------------------------------------------ photo point */
{
  const wallP = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.0),
    new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.9 }));
  wallP.position.set(X(20.3) - 0.01, 1.7, Z(32.5));
  wallP.rotation.y = -Math.PI / 2;
  scene.add(wallP);
  /* ring light + stand */
  cyl(0.03, 0.03, 1.5, M.slate, X(17.98), 0.75, Z(33.5));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 12, 40),
    new THREE.MeshStandardMaterial({ color: 0xfff3dd, emissive: 0xffeecc, emissiveIntensity: 1.6 }));
  ring.position.set(X(17.98), 1.6, Z(33.5));
  ring.rotation.y = -Math.PI / 2;
  scene.add(ring);
  /* photo mark on the floor */
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 32),
    new THREE.MeshBasicMaterial({ color: OXBLOOD }));
  mark.rotation.x = -Math.PI / 2;
  mark.position.set(X(18.75), 0.045, Z(32.5));
  scene.add(mark);
}

/* quote wall - 'Corridor of Clues' */
{
  const q = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.6),
    new THREE.MeshStandardMaterial({ map: quoteTex, roughness: 0.9 }));
  q.position.set(X(20.3) - 0.01, 1.45, Z(18));
  q.rotation.y = -Math.PI / 2;
  scene.add(q);
}

/* ------------------------------------------------------- queue + barriers */
{
  const poleMat = M.ink, beltMat = M.oxblood;
  for (const p of DATA.queuePoles) {
    cyl(0.045, 0.045, 0.95, poleMat, p.x, 0.475, p.z, 10);
    cyl(0.16, 0.17, 0.035, M.gold, p.x, 0.018, p.z, 16);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), M.gold);
    cap.position.set(p.x, 0.98, p.z); scene.add(cap);
  }
  for (const b of DATA.queueBelts) {
    const dx = b.x2 - b.x1, dz = b.z2 - b.z1;
    const len = Math.hypot(dx, dz);
    const belt = box(len, 0.065, 0.02, beltMat, (b.x1 + b.x2) / 2, 0.78,
      (b.z1 + b.z2) / 2, Math.atan2(dx, dz));
  }
}

/* ------------------------------------------------------------ registration */
for (let i = 0; i < 4; i++) {
  const bx = X(13.9 + i * 1.55 + 0.675);
  box(1.35, 1.08, 0.72, M.slate, bx, 0.54, Z(3.98), 0, false, true);
  box(1.35, 0.05, 0.78, M.ink, bx, 1.10, Z(3.98));
  const band = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.34),
    new THREE.MeshStandardMaterial({ map: skirtTex, roughness: 0.9 }));
  band.position.set(bx, 0.62, Z(3.98) + 0.37);
  band.rotation.y = Math.PI;
  scene.add(band);
}
for (const kx of [18.3, 19.2]) {   // self-service kiosks
  box(0.6, 1.5, 0.25, M.ink, X(kx), 0.75, Z(5.95));
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.36),
    new THREE.MeshBasicMaterial({ color: 0x2e3a46 }));
  s.position.set(X(kx), 1.1, Z(5.95) - 0.13); s.rotation.y = Math.PI;
  scene.add(s);
}

/* info & accessibility desk + first aid */
box(2.7, 1.06, 0.8, M.slate, X(5.15), 0.53, Z(3.0), 0, false, true);
box(2.7, 0.05, 0.86, M.gold, X(5.15), 1.08, Z(3.0));
box(2.5, 1.06, 0.8, M.slate, X(1.85), 0.53, Z(3.0), 0, false, true);
box(2.5, 0.05, 0.86, M.ink, X(1.85), 1.08, Z(3.0));
/* red cross on the first-aid post */
box(0.52, 0.14, 0.02, M.white, X(1.85), 1.45, Z(2.99 - 0.41));
box(0.14, 0.52, 0.02, M.white, X(1.85), 1.45, Z(2.99 - 0.41));
box(0.62, 0.62, 0.02, M.oxblood, X(1.85), 1.45, Z(3.0 - 0.415));

/* merch tables on the exit route */
for (const mx of [8.9, 11.8]) {
  box(2.6, 0.07, 0.75, M.darkTeal, X(mx), 0.73, Z(4.975), 0, false, true);
  box(0.08, 0.72, 0.08, M.slate, X(mx - 1.1), 0.36, Z(4.975));
  box(0.08, 0.72, 0.08, M.slate, X(mx + 1.1), 0.36, Z(4.975));
  box(0.4, 0.06, 0.3, M.oxblood, X(mx - 0.6), 0.795, Z(4.975), 0.2);
  box(0.4, 0.06, 0.3, M.gold, X(mx + 0.5), 0.795, Z(4.975), -0.1);
}

/* ------------------------------------------------- book sales 'Evidence' */
{
  /* backlist shelving against the west wall (14 m run) */
  box(0.5, 2.05, 14.0, M.ink, X(0.95), 1.02, Z(16.5), 0, false, true);
  for (const sy of [0.5, 1.05, 1.6]) box(0.42, 0.04, 13.8, M.slate, X(0.95), sy, Z(16.5));
  /* instanced books on the shelves */
  const bookGeo = new THREE.BoxGeometry(0.15, 0.24, 0.038);
  const bookMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
  const bookCols = [OXBLOOD, GOLD, TEAL, '#39424e', '#8a6f14', '#F2EAD8', '#244f4b'];
  const perShelf = 220;
  const books = new THREE.InstancedMesh(bookGeo, bookMat, perShelf * 3);
  const dummy = new THREE.Object3D(); const col = new THREE.Color();
  let idx = 0;
  for (let s = 0; s < 3; s++) {
    for (let i = 0; i < perShelf; i++) {
      const zz = Z(9.6) - (i / perShelf) * (Z(9.6) - Z(23.4));
      dummy.position.set(X(1.08) + (Math.random() - 0.5) * 0.02,
        [0.66, 1.21, 1.76][s], zz);
      dummy.scale.setScalar(0.85 + Math.random() * 0.3);
      dummy.rotation.y = 0;
      dummy.updateMatrix();
      books.setMatrixAt(idx, dummy.matrix);
      col.set(bookCols[(Math.random() * bookCols.length) | 0]);
      books.setColorAt(idx, col);
      idx++;
    }
  }
  scene.add(books);
  /* 6 display tables with book stacks */
  const stackCols = [OXBLOOD, GOLD, TEAL];
  for (let i = 0; i < 6; i++) {
    const tz = 10.775 + i * 2.35;
    box(2.2, 0.07, 0.75, M.darkTeal, X(3.3), 0.73, Z(tz), 0, false, true);
    box(0.09, 0.72, 0.09, M.slate, X(2.35), 0.36, Z(tz));
    box(0.09, 0.72, 0.09, M.slate, X(4.25), 0.36, Z(tz));
    for (let s = 0; s < 3; s++) {
      const hgt = 0.06 * (2 + (s % 2));
      box(0.42, hgt, 0.3,
        new THREE.MeshStandardMaterial({ color: stackCols[s], roughness: 0.8 }),
        X(2.6 + s * 0.72), 0.765 + hgt / 2, Z(tz + (s - 1) * 0.06), (s - 1) * 0.18);
    }
  }
  /* POS counters */
  box(2.0, 1.05, 0.8, M.darkTeal, X(2.1), 0.52, Z(8.6), 0, false, true);
  const posScr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34),
    new THREE.MeshBasicMaterial({ color: 0x2e3a46 }));
  posScr.position.set(X(2.1), 1.25, Z(8.6)); posScr.rotation.x = -0.25;
  scene.add(posScr);
  cyl(0.18, 0.2, 0.06, M.ink, X(1.6), 1.11, Z(8.6));
  cyl(0.18, 0.2, 0.06, M.ink, X(2.6), 1.11, Z(8.6));
  /* stock cages */
  for (let i = 0; i < 3; i++) {
    const cx = X(1.6 + i * 1.2);
    const cage = box(1.0, 1.2, 1.2, new THREE.MeshStandardMaterial({
      color: 0x9AA3AB, transparent: true, opacity: 0.25 }), cx, 0.6, Z(25.55));
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.0, 1.2, 1.2)),
      new THREE.LineBasicMaterial({ color: GOLD }));
    edges.position.set(cx, 0.6, Z(25.55));
    scene.add(edges);
    box(0.8, 0.5, 0.9, M.cream, cx, 0.25, Z(25.55));
  }
}

/* -------------------------------------------------- cafe 'The Tide Pool' */
{
  box(3.4, 1.05, 1.2, M.darkTeal, X(2.6), 0.52, Z(28.6), 0, false, true);
  box(3.5, 0.06, 1.3, M.cream, X(2.6), 1.08, Z(28.6));
  cyl(0.16, 0.16, 0.3, M.ink, X(3.4), 1.26, Z(28.6));   // espresso machine
  box(0.5, 0.35, 0.4, M.ink, X(2.1), 1.28, Z(28.6));
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5),
    new THREE.MeshStandardMaterial({ color: INK }));
  menu.position.set(X(2.6), 2.2, Z(29.3));
  scene.add(menu);
  for (let i = 0; i < 5; i++) {
    const cy = 29.75 + i * 0.63;
    cyl(0.05, 0.05, 0.7, M.ink, X(2.6), 0.35, Z(cy));
    cyl(0.34, 0.34, 0.05, M.gold, X(2.6), 0.72, Z(cy), 24);
    cyl(0.16, 0.16, 0.44, M.slate, X(2.05), 0.22, Z(cy), 12);
    cyl(0.16, 0.16, 0.44, M.slate, X(3.15), 0.22, Z(cy), 12);
  }
}

/* ------------------------------------------------- mingling cocktail area */
for (const mx of [7.7, 8.6, 12.0, 12.9]) {
  for (const my of [15.0, 17.4, 19.8]) {
    cyl(0.05, 0.05, 1.05, M.ink, X(mx), 0.52, Z(my));
    cyl(0.38, 0.38, 0.045, M.gold, X(mx), 1.06, Z(my), 24);
    cyl(0.3, 0.3, 0.03, M.ink, X(mx), 0.02, Z(my), 24);
  }
}

/* ------------------------------------------------- holding: now-serving */
for (const nx of [10.45, 11.75]) {
  cyl(0.05, 0.05, 1.1, M.slate, X(nx), 0.55, Z(10.35));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.66),
    new THREE.MeshBasicMaterial({ map: nowTex }));
  p.position.set(X(nx), 1.45, Z(10.35) - 0.03);
  p.rotation.y = Math.PI;
  scene.add(p);
  const frame = box(1.12, 0.73, 0.03, M.ink, X(nx), 1.45, Z(10.35));
}

/* ------------------------------------------------------ auditorium chairs */
{
  const allChairs = DATA.chairs.concat(DATA.companions);
  const seatG = new THREE.BoxGeometry(0.46, 0.05, 0.4);
  const backG = new THREE.BoxGeometry(0.46, 0.5, 0.05);
  const legG = new THREE.BoxGeometry(0.05, 0.42, 0.4);
  const n = allChairs.length;
  const seats = new THREE.InstancedMesh(seatG,
    new THREE.MeshStandardMaterial({ color: 0xEDE6D3, roughness: 0.85 }), n);
  const backs = new THREE.InstancedMesh(backG, M.slate, n);
  const legsA = new THREE.InstancedMesh(legG, M.slate, n);
  const legsB = new THREE.InstancedMesh(legG, M.slate, n);
  const d = new THREE.Object3D();
  allChairs.forEach((c, i) => {
    d.position.set(c.x, 0.44, c.z); d.rotation.y = 0; d.updateMatrix();
    seats.setMatrixAt(i, d.matrix);
    d.position.set(c.x, 0.69, c.z + 0.185); d.updateMatrix();
    backs.setMatrixAt(i, d.matrix);
    d.position.set(c.x - 0.215, 0.22, c.z); d.updateMatrix();
    legsA.setMatrixAt(i, d.matrix);
    d.position.set(c.x + 0.215, 0.22, c.z); d.updateMatrix();
    legsB.setMatrixAt(i, d.matrix);
  });
  scene.add(seats, backs, legsA, legsB);
  /* wheelchair spaces */
  for (const w of DATA.wcPads) {
    box(0.6, 0.035, 0.95, M.teal, w.x, 0.045, w.z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 28),
      new THREE.MeshBasicMaterial({ color: TEAL }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(w.x, 0.068, w.z);
    scene.add(ring);
  }
}

/* ------------------------------------------------------ green room (box) */
{
  const part = new THREE.MeshStandardMaterial({
    color: 0x232c37, roughness: 0.9, side: THREE.DoubleSide });
  box(4.9, 2.3, 0.1, part, X(2.95), 1.15, Z(34.0));            // south
  box(0.1, 2.3, 2.0, part, X(5.4), 1.15, Z(34.9));             // east low
  box(0.1, 2.3, 2.2, part, X(5.4), 1.15, Z(38.3));             // east high
  box(0.9, 0.5, 0.06, part, X(5.4), 1.9, Z(36.6));             // door header
  /* furniture */
  box(1.9, 0.4, 0.8, M.oxblood, X(1.55), 0.35, Z(35.6), 0, true);
  box(1.9, 0.55, 0.16, M.oxblood, X(1.55), 0.72, Z(35.25), 0, true);
  armchair(X(4.3), 0, Z(35.5), Math.PI / 2 + Math.PI);
  box(1.0, 0.75, 0.42, M.slate, X(2.6), 0.38, Z(38.9), 0, true);
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1),
    new THREE.MeshBasicMaterial({ color: 0xF7EFD2 }));
  mirror.position.set(X(2.6), 1.7, Z(39.55));
  scene.add(mirror);
  box(0.6, 0.85, 0.6, M.white, X(4.6), 0.43, Z(38.9), 0, true);
  cyl(0.22, 0.28, 0.5, M.ink, X(4.7), 0.25, Z(36.8));
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 10),
    new THREE.MeshStandardMaterial({ color: 0x4a5d4a, roughness: 0.9 }));
  leaf.position.set(X(4.7), 1.0, Z(36.8));
  scene.add(leaf);
}

/* -------------------------------------------------------------- totems */
const totemTex = (label) => makeCanvas(512, 640, (ctx, w, h) => {
  ctx.fillStyle = INK; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 16;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.fillStyle = GOLD; ctx.textAlign = 'center';
  ctx.font = `900 84px ${SERIF}`;
  const words = label.split(' ');
  const lines = [];
  if (words.length === 1) lines.push(words[0]);
  else lines.push(words[0], words.slice(1).join(' '));
  lines.forEach((ln, i) => ctx.fillText(ln, w / 2, 240 + i * 100));
  ctx.fillStyle = CREAM;
  ctx.font = `600 40px ${SANS}`;
  ctx.fillText('NOBODY LEAVES KL', w / 2, h - 90);
});
for (const t of DATA.totems) {
  cyl(0.04, 0.04, 1.7, M.slate, t.x, 0.85, t.z, 8);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.85),
    new THREE.MeshBasicMaterial({ map: totemTex(t.label), side: THREE.DoubleSide }));
  p.position.set(t.x, 1.85, t.z);
  p.lookAt(0, 1.85, 0);
  scene.add(p);
}

/* --------------------------------------------------------------- people */
{
  const g = new THREE.CapsuleGeometry(0.17, 0.95, 6, 12);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const n = DATA.people.length;
  const pm = new THREE.InstancedMesh(g, mat, n);
  const d = new THREE.Object3D(); const col = new THREE.Color();
  const clothes = ['#39424e', '#4a5462', '#2E6E6A', '#5d2730', '#D8C9A8',
                   '#8a9099', '#1d2630', '#726a55'];
  DATA.people.forEach((pp, i) => {
    if (pp.seated) {
      d.position.set(pp.x, 0.42, pp.z + 0.02);
      d.scale.set(1, 0.62, 1);
    } else {
      d.position.set(pp.x, 0.665, pp.z);
      d.scale.set(1, 1, 1);
    }
    d.rotation.y = Math.random() * Math.PI * 2;
    d.updateMatrix();
    pm.setMatrixAt(i, d.matrix);
    col.set(clothes[pp.c % clothes.length]);
    pm.setColorAt(i, col);
  });
  scene.add(pm);
  /* stewards in gold */
  const sg = new THREE.CapsuleGeometry(0.17, 0.98, 6, 12);
  const sm = new THREE.InstancedMesh(sg,
    new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.55 }),
    DATA.stewards.length);
  DATA.stewards.forEach((s, i) => {
    d.position.set(s.x, 0.68, s.z); d.scale.set(1, 1, 1);
    d.rotation.y = Math.random() * Math.PI * 2; d.updateMatrix();
    sm.setMatrixAt(i, d.matrix);
  });
  scene.add(sm);
}

/* ----------------------------------------------------- journey flow dots */
const flowGroup = new THREE.Group();
scene.add(flowGroup);
const flowPts = DATA.journey.map(p => new THREE.Vector3(p[0], 0.16, p[1]));
const flowSegs = [];
for (let i = 0; i < flowPts.length - 1; i++) {
  flowSegs.push({ a: flowPts[i], b: flowPts[i + 1],
    len: flowPts[i].distanceTo(flowPts[i + 1]) });
}
const flowTotal = flowSegs.reduce((s, x) => s + x.len, 0);
const NDOTS = 34;
const dots = [];
for (let i = 0; i < NDOTS; i++) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10),
    new THREE.MeshBasicMaterial({ color: OXBLOOD }));
  m.userData.offset = (i / NDOTS) * flowTotal;
  flowGroup.add(m); dots.push(m);
}
function updateFlow(dt) {
  for (const d of dots) {
    d.userData.offset = (d.userData.offset + dt * 2.1) % flowTotal;
    let s = d.userData.offset;
    for (const seg of flowSegs) {
      if (s <= seg.len || seg === flowSegs[flowSegs.length - 1]) {
        const t = Math.min(s / seg.len, 1);
        d.position.lerpVectors(seg.a, seg.b, t);
        break;
      }
      s -= seg.len;
    }
  }
}

/* ---------------------------------------------------------- zone sprites */
const labelGroup = new THREE.Group();
scene.add(labelGroup);
const ZNUM = { entrance: 1, registration: 2, infodesk: 3, firstaid: 4,
  sales: 5, cafe: 6, mingling: 7, holding: 8, seating: 9, stage: 10,
  queue: 11, corridor: 12, signing: 13, photo: 14, merch: 15, greenroom: 16 };
for (const z of DATA.zones) {
  const short = {
    entrance: 'ENTRANCE & SCREENING', registration: "REGISTRATION",
    infodesk: 'INFO & ACCESSIBILITY', firstaid: 'FIRST AID & SECURITY',
    sales: "BOOK SALES 'THE EVIDENCE ROOM'", cafe: "CAFE 'THE TIDE POOL'",
    mingling: 'MINGLING LOUNGE', holding: 'HOLDING & NUMBER-CALL',
    seating: 'Q&A SEATING (200 + 4 WC)', stage: "Q&A STAGE 'ON THE RECORD'",
    queue: 'SIGNING QUEUE (~32 m)', corridor: "'CORRIDOR OF CLUES'",
    signing: 'SIGNING TABLE (5.2 m)', photo: "PHOTO 'THE ALIBI WALL'",
    merch: 'LAST-CHANCE MERCH', greenroom: 'AUTHOR GREEN ROOM' }[z.id];
  const tex = makeCanvas(512, 128, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(242,234,216,0.92)';
    const r = 26;
    ctx.beginPath();
    ctx.moveTo(r, 2); ctx.lineTo(w - r, 2);
    ctx.arcTo(w - 2, 2, w - 2, h / 2, r); ctx.arcTo(w - 2, h - 2, w / 2, h - 2, r);
    ctx.arcTo(2, h - 2, 2, h / 2, r); ctx.arcTo(2, 2, w / 2, 2, r);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = z.border; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = OXBLOOD; ctx.textAlign = 'center';
    ctx.font = `900 60px ${SANS}`;
    ctx.fillText(String(ZNUM[z.id]).padStart(2, '0'), 70, h / 2 + 22);
    ctx.fillStyle = INK; ctx.font = `700 40px ${SANS}`;
    ctx.fillText(short, w / 2 + 30, h / 2 + 15);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, transparent: true, depthTest: false }));
  sp.scale.set(3.1, 0.78, 1);
  const isTall = (z.d > z.w);
  sp.position.set(z.x, 4.9, z.z);
  if (z.id === 'corridor') sp.position.x -= 1.1;
  if (z.id === 'queue') sp.position.x -= 0.4;
  if (z.id === 'signing' || z.id === 'photo') sp.position.y = 4.1;
  labelGroup.add(sp);
}

/* ----------------------------------------------------------- interactions */
const fly = { active: false, t0: 0, dur: 1500,
  fromP: new THREE.Vector3(), toP: new THREE.Vector3(),
  fromT: new THREE.Vector3(), toT: new THREE.Vector3() };
function goTo(name) {
  const p = DATA.presets[name];
  if (!p) return;
  fly.active = true; fly.t0 = performance.now();
  fly.fromP.copy(camera.position); fly.toP.set(...p.pos);
  fly.fromT.copy(controls.target); fly.toT.set(...p.look);
}
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

document.querySelectorAll('.views button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.views button')
      .forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    goTo(btn.dataset.view);
  });
});

window.addEventListener('keydown', e => {
  const map = { '0': 'overview', '1': 'entry', '2': 'registration',
    '3': 'sales', '4': 'cafe', '5': 'auditorium', '6': 'stage',
    '7': 'queue', '8': 'signing', '9': 'photo' };
  if (map[e.key]) {
    const btn = document.querySelector(`[data-view="${map[e.key]}"]`);
    if (btn) btn.click();
  }
});

document.getElementById('tgl-labels').addEventListener('change', e => {
  labelGroup.visible = e.target.checked;
});
document.getElementById('tgl-flow').addEventListener('change', e => {
  flowGroup.visible = e.target.checked;
});
document.getElementById('tgl-orbit').addEventListener('change', e => {
  controls.autoRotate = e.target.checked;
  controls.autoRotateSpeed = 0.6;
});
document.getElementById('btn-shot').addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = 'nobody_leaves_kl_still.png';
  a.href = renderer.domElement.toDataURL('image/png');
  a.click();
});
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.getElementById('tgl-flow').checked = false;
  flowGroup.visible = false;
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ---------------------------------------------------------------- loop */
const clock = new THREE.Clock();
let firstFrame = true;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (fly.active) {
    const t = Math.min((performance.now() - fly.t0) / fly.dur, 1);
    const k = ease(t);
    camera.position.lerpVectors(fly.fromP, fly.toP, k);
    controls.target.lerpVectors(fly.fromT, fly.toT, k);
    if (t >= 1) fly.active = false;
  }
  if (flowGroup.visible) updateFlow(dt);
  controls.update();
  renderer.render(scene, camera);
  if (firstFrame) {
    firstFrame = false;
    const l = document.getElementById('loader');
    l.classList.add('done');
    setTimeout(() => l.remove(), 600);
  }
}
animate();
