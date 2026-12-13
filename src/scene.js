// LILYWICK 3D mandala: five brass rings of oil lamps, a photo petal on each ring,
// a blue water lily on dark water at the centre, oil drops falling through.
// Bundled to assets/js/scene.js with esbuild (see README). Driven by setProgress(t).
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, FogExp2, Group, Mesh, InstancedMesh,
  Object3D, Vector3, Vector2, MathUtils, CircleGeometry, RingGeometry, TorusGeometry,
  LatheGeometry, ConeGeometry, SphereGeometry, CylinderGeometry, ShapeGeometry, Shape,
  TubeGeometry, CatmullRomCurve3, BufferGeometry, Float32BufferAttribute, Points,
  PointsMaterial, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial,
  PointLight, HemisphereLight, DirectionalLight, CanvasTexture, TextureLoader, SRGBColorSpace,
  ACESFilmicToneMapping, DoubleSide, AdditiveBlending, PMREMGenerator, RepeatWrapping,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export const RING_RADII = [9.2, 7.4, 5.8, 4.4, 3.1];
const LAMPS_PER_RING = [26, 22, 18, 14, 10];
const PETAL_H = [3.3, 3.0, 2.7, 2.4, 2.1];
const PETAL_STEP = MathUtils.degToRad(72);
const PETAL_START = MathUtils.degToRad(-90);
const GROUND = 0x260b07;
const BRASS = 0xc8963e;
const LILY = 0x9d8cf2;

function petalShape(w, h) {
  const s = new Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(w * 0.62, h * 0.08, w * 0.6, h * 0.62, 0, h);
  s.bezierCurveTo(-w * 0.6, h * 0.62, -w * 0.62, h * 0.08, 0, 0);
  return s;
}

function petalGeometry(w, h, bend = 0) {
  const g = new ShapeGeometry(petalShape(w, h), 24);
  const p = g.attributes.position;
  const uv = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    uv.push(x / w + 0.5, y / h);
    if (bend) p.setZ(i, bend * (x / w) * (x / w) * h - bend * 0.15 * Math.sin((y / h) * Math.PI) * h);
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function petalRim(w, h) {
  const s = petalShape(w, h);
  const pts = s.getPoints(40).map((v) => new Vector3(v.x, v.y, 0.01));
  return new TubeGeometry(new CatmullRomCurve3(pts, true), 120, 0.035, 6, true);
}

function floorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#3a120c';
  g.fillRect(0, 0, 1024, 1024);
  const grad = g.createRadialGradient(512, 512, 40, 512, 512, 520);
  grad.addColorStop(0, 'rgba(90,30,20,0.55)');
  grad.addColorStop(1, 'rgba(20,6,4,0.9)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 1024);
  g.strokeStyle = 'rgba(236,190,150,0.10)';
  g.lineWidth = 1.2;
  for (let r = 30; r < 512; r += 18) { g.beginPath(); g.arc(512, 512, r, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = 'rgba(236,190,150,0.16)';
  for (let ring = 0; ring < 14; ring++) {
    const r = 60 + ring * 32, n = 24 + ring * 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.13;
      g.beginPath(); g.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 1.6, 0, Math.PI * 2); g.fill();
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function flameTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 84, 2, 32, 74, 60);
  grad.addColorStop(0, 'rgba(255,250,220,1)');
  grad.addColorStop(0.25, 'rgba(255,200,110,0.9)');
  grad.addColorStop(0.6, 'rgba(240,120,40,0.35)');
  grad.addColorStop(1, 'rgba(200,60,20,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(32, 4);
  g.bezierCurveTo(58, 60, 56, 120, 32, 124);
  g.bezierCurveTo(8, 120, 6, 60, 32, 4);
  g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

// Cover-crop a photo texture onto the petal's 0..1 UVs.
function coverFit(tex, aspect) {
  const img = tex.image;
  const ia = img.width / img.height;
  tex.wrapS = tex.wrapT = RepeatWrapping;
  if (ia > aspect) { tex.repeat.set(aspect / ia, 1); tex.offset.set((1 - aspect / ia) / 2, 0); }
  else { tex.repeat.set(1, ia / aspect); tex.offset.set(0, (1 - ia / aspect) / 2); }
  tex.needsUpdate = true;
}

const smooth = (a, b, x) => { const t = MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function createScene(canvas, { photos = [], mobile = false, onReady } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: !mobile, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, mobile ? 1.5 : 2));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  scene.background = new Color(GROUND);
  scene.fog = new FogExp2(GROUND, 0.028);
  const pmrem = new PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.32;

  const camera = new PerspectiveCamera(40, 1, 0.05, 120);
  scene.add(new HemisphereLight(0xffd9b0, 0x2a0d08, 0.35));
  const moon = new DirectionalLight(0xc9c2ff, 0.45);
  moon.position.set(-6, 14, 4);
  scene.add(moon);

  const mandala = new Group();
  scene.add(mandala);

  // Floor
  const floor = new Mesh(new CircleGeometry(16, 96), new MeshStandardMaterial({ map: floorTexture(), roughness: 0.92, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2;
  mandala.add(floor);

  const brass = new MeshStandardMaterial({ color: BRASS, metalness: 1, roughness: 0.3 });
  const brassDull = new MeshStandardMaterial({ color: 0x7a5426, metalness: 0.8, roughness: 0.55 });
  const clay = new MeshStandardMaterial({ color: 0x8a3b22, roughness: 0.82, metalness: 0 });
  const flameMat = new MeshBasicMaterial({ map: flameTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });

  // Diya lamp cup profile
  const cupPts = [[0, 0], [0.1, 0.005], [0.17, 0.04], [0.2, 0.09], [0.19, 0.1], [0.15, 0.06], [0, 0.05]].map(([x, y]) => new Vector2(x, y));
  const cupGeo = new LatheGeometry(cupPts, 18);
  const flameGeo = new ConeGeometry(0.075, 0.32, 8, 1, true);
  flameGeo.translate(0, 0.25, 0);

  const rings = [];
  const dummy = new Object3D();
  RING_RADII.forEach((R, k) => {
    const torus = new Mesh(new TorusGeometry(R, 0.055, 10, 260), brass);
    torus.rotation.x = Math.PI / 2;
    torus.position.y = 0.05;
    mandala.add(torus);
    const band = new Mesh(new RingGeometry(R - 0.32, R - 0.26, 200), brassDull);
    band.rotation.x = -Math.PI / 2;
    band.position.y = 0.012;
    mandala.add(band);

    const n = LAMPS_PER_RING[k];
    const cups = new InstancedMesh(cupGeo, clay, n);
    const flames = new InstancedMesh(flameGeo, flameMat, n);
    const base = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + k * 0.21;
      dummy.position.set(Math.cos(a) * (R + 0.28), 0.02, Math.sin(a) * (R + 0.28));
      dummy.rotation.set(0, -a, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      cups.setMatrixAt(i, dummy.matrix);
      base.push(dummy.position.clone());
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      flames.setMatrixAt(i, dummy.matrix);
    }
    mandala.add(cups, flames);

    // Photo petal standing on the ring, leaning outward
    const h = PETAL_H[k], w = h * 0.74;
    const a = PETAL_START + k * PETAL_STEP;
    const petal = new Group();
    const photoMat = new MeshBasicMaterial({ color: 0x3a2018, side: DoubleSide, transparent: true, opacity: 1 });
    const face = new Mesh(petalGeometry(w, h, 0.05), photoMat);
    const rim = new Mesh(petalRim(w, h), brass);
    petal.add(face, rim);
    petal.position.set(Math.cos(a) * R, 0.08, Math.sin(a) * R);
    petal.lookAt(Math.cos(a) * (R + 10), 0.08, Math.sin(a) * (R + 10));
    petal.rotateX(-0.28);
    mandala.add(petal);

    const light = new PointLight(0xffb469, 0, R * 1.2, 1.6);
    light.position.set(Math.cos(a) * (R + 1.2), 1.4, Math.sin(a) * (R + 1.2));
    mandala.add(light);

    rings.push({ R, k, a, h, w, flames, base, n, petal, photoMat, light, lit: 0 });
  });

  // Centre: dark water, pads, blue water lily
  const pool = new Mesh(new CircleGeometry(2.25, 72), new MeshPhysicalMaterial({ color: 0x0c0405, roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = 0.03;
  mandala.add(pool);
  const padMat = new MeshStandardMaterial({ color: 0x24502f, roughness: 0.55, side: DoubleSide });
  [[0.9, 0.6, 0.62], [-1.0, -0.5, 0.5], [0.2, -1.25, 0.42]].forEach(([x, z, r], i) => {
    const pad = new Mesh(new CircleGeometry(r, 40, 0.3, Math.PI * 2 - 0.45), padMat);
    pad.rotation.set(-Math.PI / 2, 0, i * 1.7);
    pad.position.set(x, 0.045, z);
    mandala.add(pad);
  });
  const lily = new Group();
  const lilyMat = new MeshPhysicalMaterial({ color: LILY, roughness: 0.42, sheen: 0.8, sheenColor: new Color(0xd8d0ff), emissive: new Color(0x2b1f6b), emissiveIntensity: 0.35, side: DoubleSide });
  const lilyInner = lilyMat.clone();
  lilyInner.color = new Color(0xb9adff);
  const layers = [[12, 0.62, 1.12, 1.15, lilyMat], [10, 0.5, 0.92, 0.72, lilyMat], [8, 0.38, 0.7, 0.38, lilyInner]];
  layers.forEach(([count, w, h, tilt, mat], li) => {
    const g = petalGeometry(w, h, 0.18);
    for (let i = 0; i < count; i++) {
      const m = new Mesh(g, mat);
      const a = (i / count) * Math.PI * 2 + li * 0.3;
      m.rotation.order = 'YXZ';
      m.rotation.y = -a;
      m.rotation.x = -tilt;
      m.position.y = 0.1 + li * 0.05;
      lily.add(m);
    }
  });
  const stamen = new InstancedMesh(new CylinderGeometry(0.012, 0.018, 0.28, 5), new MeshStandardMaterial({ color: 0xf0c04a, roughness: 0.5, emissive: 0x5a3a00, emissiveIntensity: 0.4 }), 36);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2, r = 0.08 + (i % 3) * 0.035;
    dummy.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r);
    dummy.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    stamen.setMatrixAt(i, dummy.matrix);
  }
  lily.add(stamen);
  lily.position.y = 0.04;
  mandala.add(lily);
  const centreLight = new PointLight(0xc4b8ff, 0, 7, 1.4);
  centreLight.position.set(0, 2.2, 0);
  mandala.add(centreLight);

  // Oil drops and ripples
  const dropMat = new MeshPhysicalMaterial({ color: 0xe8b04a, roughness: 0.05, transmission: 0.55, thickness: 0.2, ior: 1.47, emissive: 0x6a3a08, emissiveIntensity: 0.5 });
  const dropGeo = new SphereGeometry(0.07, 16, 12);
  dropGeo.scale(1, 1.55, 1);
  const rippleMat = new MeshBasicMaterial({ color: 0xffd38a, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending });
  const drops = [];
  for (let i = 0; i < 7; i++) {
    const d = new Mesh(dropGeo, dropMat);
    const ripple = new Mesh(new RingGeometry(0.06, 0.085, 48), rippleMat.clone());
    ripple.rotation.x = -Math.PI / 2;
    mandala.add(d, ripple);
    drops.push({ d, ripple, phase: i / 7, x: 0, z: 0, seed: Math.random() * 10 });
  }

  // Warm dust in the air
  const dustCount = mobile ? 260 : 600;
  const dpos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = Math.sqrt(Math.random()) * 12, a = Math.random() * Math.PI * 2;
    dpos.set([Math.cos(a) * r, Math.random() * 7, Math.sin(a) * r], i * 3);
  }
  const dustGeo = new BufferGeometry();
  dustGeo.setAttribute('position', new Float32BufferAttribute(dpos, 3));
  const dust = new Points(dustGeo, new PointsMaterial({ color: 0xffcf9a, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }));
  scene.add(dust);

  // Photos onto petals (hotlinked Unsplash, CORS allowed)
  const loader = new TextureLoader();
  loader.setCrossOrigin('anonymous');
  let loaded = 0;
  rings.forEach((ring, k) => {
    const url = photos[k];
    if (!url) return;
    loader.load(url, (tex) => {
      tex.colorSpace = SRGBColorSpace;
      coverFit(tex, ring.w / ring.h);
      ring.photoMat.map = tex;
      ring.photoMat.color.set(0xffffff);
      ring.photoMat.needsUpdate = true;
      loaded++;
      if (loaded === 1 && onReady) onReady();
    }, undefined, () => {});
  });

  // Camera keys in cylindrical coordinates around the centre: angle, radius, height, look target
  const keys = [];
  keys.push({ ang: PETAL_START - 0.6, rad: 0.02, y: 23, look: new Vector3(0, 0, 0) });
  rings.forEach((ring) => {
    const lookY = 0.08 + ring.h * 0.48;
    const lookAt = new Vector3(Math.cos(ring.a) * (ring.R + 0.35), lookY, Math.sin(ring.a) * (ring.R + 0.35));
    keys.push({ ang: ring.a - 0.2, rad: ring.R + ring.h * 2.5, y: ring.h * 1.35, look: lookAt });
    keys.push({ ang: ring.a, rad: ring.R + ring.h * 0.95, y: lookY + 0.15, look: lookAt });
  });
  keys.push({ ang: PETAL_START + 5 * PETAL_STEP + 0.5, rad: 2.9, y: 2.3, look: new Vector3(0, 0.35, 0) });
  keys.push({ ang: PETAL_START + 5 * PETAL_STEP + 1.4, rad: 0.02, y: 16, look: new Vector3(0, 0, 0) });
  const KEY_COUNT = keys.length; // 13: hero, 5 x (approach, into), centre, all lit

  const tmpLook = new Vector3();
  const state = { t: 0, pointer: new Vector2(), pointerSmooth: new Vector2(), drag: 0, dragSmooth: 0 };

  function placeCamera(t) {
    const i = MathUtils.clamp(Math.floor(t), 0, KEY_COUNT - 2);
    const f = smooth(0, 1, t - i);
    const A = keys[i], B = keys[i + 1];
    const ang = MathUtils.lerp(A.ang, B.ang, f) + state.dragSmooth;
    const rad = MathUtils.lerp(A.rad, B.rad, f);
    const y = MathUtils.lerp(A.y, B.y, f);
    camera.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    tmpLook.lerpVectors(A.look, B.look, f);
    tmpLook.x += state.pointerSmooth.x * 0.35;
    tmpLook.y += state.pointerSmooth.y * 0.25;
    camera.up.set(0, 1, 0);
    if (rad < 0.5) camera.up.set(Math.cos(ang), 0, Math.sin(ang));
    camera.lookAt(tmpLook);
  }

  function litFor(k, t) {
    // ring k lights as its approach key (1 + 2k) comes in; all rings lit at the last key
    return Math.max(smooth(2 * k + 0.3, 2 * k + 1, t), smooth(KEY_COUNT - 2, KEY_COUNT - 1, t));
  }

  let w = 1, h = 1;
  function resize() {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 58 : 40;
    camera.updateProjectionMatrix();
  }
  resize();

  let running = false, raf = 0, last = performance.now(), clock = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; clock += dt;
    state.pointerSmooth.lerp(state.pointer, 0.06);
    state.dragSmooth += (state.drag - state.dragSmooth) * 0.08;
    state.drag *= 0.96;
    placeCamera(state.t);

    rings.forEach((ring) => {
      const lit = litFor(ring.k, state.t);
      ring.lit = lit;
      ring.light.intensity = lit * (6 + Math.sin(clock * 9 + ring.k) * 0.6);
      ring.photoMat.opacity = 0.35 + lit * 0.65;
      for (let i = 0; i < ring.n; i++) {
        const show = smooth(i / ring.n - 0.05, i / ring.n + 0.05, lit * 1.1);
        const fl = 1 + Math.sin(clock * 11 + i * 2.3) * 0.12 + Math.sin(clock * 23 + i) * 0.06;
        dummy.position.copy(ring.base[i]);
        dummy.position.y += 0.07;
        dummy.rotation.set(0, 0, Math.sin(clock * 5 + i) * 0.06);
        dummy.scale.set(show, show * fl, show);
        dummy.updateMatrix();
        ring.flames.setMatrixAt(i, dummy.matrix);
      }
      ring.flames.instanceMatrix.needsUpdate = true;
    });
    const centre = smooth(KEY_COUNT - 3.6, KEY_COUNT - 2, state.t);
    centreLight.intensity = 2 + centre * 6;
    lily.rotation.y = clock * 0.05;
    lily.scale.setScalar(0.92 + centre * 0.12);

    drops.forEach((o) => {
      const p = (clock * 0.22 + o.phase) % 1;
      if (p < o.lastP) { o.x = (Math.random() - 0.5) * 1.6; o.z = (Math.random() - 0.5) * 1.6; }
      o.lastP = p;
      const fall = Math.min(1, p / 0.7);
      o.d.position.set(o.x, 9 - fall * fall * 8.95, o.z);
      o.d.visible = p < 0.7;
      const rp = p < 0.7 ? 0 : (p - 0.7) / 0.3;
      o.ripple.position.set(o.x, 0.05, o.z);
      o.ripple.scale.setScalar(1 + rp * 9);
      o.ripple.material.opacity = p < 0.7 ? 0 : (1 - rp) * 0.7;
    });
    dust.rotation.y = clock * 0.01;

    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }

  return {
    keyCount: KEY_COUNT,
    setProgress(t) { state.t = MathUtils.clamp(t, 0, KEY_COUNT - 1); },
    setPointer(x, y) { state.pointer.set(x, y); },
    nudge(dx) { state.drag = MathUtils.clamp(state.drag + dx, -0.6, 0.6); },
    resize,
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    renderOnce() { frame(performance.now()); },
    snapshot() { return canvas.toDataURL('image/webp', 0.85); },
    dispose() {
      running = false; cancelAnimationFrame(raf);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); });
      envTex.dispose(); pmrem.dispose(); renderer.dispose();
    },
  };
}
