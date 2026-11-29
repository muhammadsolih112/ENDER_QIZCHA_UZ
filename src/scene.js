// Ender Qizcha — End olamining Three.js sahnasi va 3D skin ko‘rinishi.
// Sahifa bu fayl yuklanmasa ham to‘liq ishlaydi: fon binafsha CSS bo‘lib qoladi.
const root = document.documentElement;
// 3D parvoz har doim yoqilgan: saytga kirilganda sahna avtomatik harakatlanadi.
const reduced = false;
const mobile = matchMedia('(max-width: 700px), (hover: none) and (pointer: coarse)').matches;
const self = document.querySelector('script[data-scene]');
const THREE_URLS = [
  self?.dataset.three,
  'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js',
  'https://unpkg.com/three@0.160.0/build/three.module.min.js'
].filter(Boolean);

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

async function loadThree() {
  for (const url of THREE_URLS) {
    try { return await import(url); } catch { /* keyingi manba */ }
  }
  throw new Error('three.js yuklanmadi');
}

function rng(seed) { // mulberry32 — har safar bir xil joylashuv
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const smooth = x => x * x * (3 - 2 * x);

async function main() {
  if (!webglAvailable()) { root.classList.add('no-webgl'); return; }
  let THREE;
  try { THREE = await loadThree(); } catch { root.classList.add('no-webgl'); return; }
  const canvas = document.getElementById('end3d');
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: mobile ? 'low-power' : 'high-performance' });
  } catch { root.classList.add('no-webgl'); return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1 : 1.75));
  renderer.setClearColor(0x0b0712, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x140a20, mobile ? 0.0052 : 0.0046);
  const camera = new THREE.PerspectiveCamera(mobile ? 62 : 55, 1, 0.1, 600);

  scene.add(new THREE.HemisphereLight(0xb487ff, 0x1a0a24, 1.6));
  const sun = new THREE.DirectionalLight(0xffc2ee, 2.2);
  sun.position.set(30, 50, 40);
  scene.add(sun);

  const R = rng(20261121);
  const Lambert = mobile ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;

  // --- Piksel teksturalar (Minecraft bloklari) ---
  function pixelTexture(palette, glow) {
    const c = document.createElement('canvas'); c.width = c.height = 16;
    const g = c.getContext('2d'); const r = rng(palette.length * 977 + (glow ? 5 : 0));
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      g.fillStyle = palette[Math.floor(r() * palette.length)];
      g.fillRect(x, y, 1, 1);
    }
    if (glow) for (let i = 0; i < 14; i++) { g.fillStyle = glow; g.fillRect(Math.floor(r() * 15), Math.floor(r() * 15), 1 + Math.floor(r() * 2), 1); }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  const tex = {
    endstone: pixelTexture(['#dedfa3', '#d3d495', '#e6e6b2', '#c7c88a', '#d9da9c']),
    obsidian: pixelTexture(['#0f0a18', '#140d20', '#1b1129', '#0b0712', '#22163a'], '#3c2366'),
    crying: pixelTexture(['#130a1f', '#1d1030', '#0d0716'], '#a64dff'),
    purpur: pixelTexture(['#a77aa7', '#b386b3', '#9a6c9a', '#c095c0'])
  };
  const mats = {
    endstone: new Lambert({ map: tex.endstone }),
    obsidian: new Lambert({ map: tex.obsidian, color: 0xb9a6d6 }),
    crying: new Lambert({ map: tex.crying, emissive: 0x5b1aa8, emissiveIntensity: 0.55 }),
    purpur: new Lambert({ map: tex.purpur })
  };
  const unitBox = new THREE.BoxGeometry(1, 1, 1);

  function glowTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,190,240,.9)'); grad.addColorStop(.35, 'rgba(190,90,255,.35)'); grad.addColorStop(1, 'rgba(120,40,200,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const glowMap = glowTexture();
  function glow(size, opacity = 0.8) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity }));
    s.scale.setScalar(size); return s;
  }

  // --- Kamera yo‘li: boshi → yangi videolar → haqida → footer (portal) ---
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const camPath = new THREE.CatmullRomCurve3([
    v(0, 11, 74), v(7, 6, 42), v(5.5, 2.4, 19.5), v(-6, 4, 10), v(-28, 6.5, 34), v(-46, 4.5, 20), v(-62, 3.2, 14.5)
  ], false, 'centripetal');
  const lookPath = new THREE.CatmullRomCurve3([
    v(0, 4, -90), v(1, 1, -60), v(-3, 0.5, -40), v(-30, 0, -28), v(-74, 11, 10), v(-80, 1.5, 14), v(-82, 1.6, 14)
  ], false, 'centripetal');
  const pathSamples = camPath.getSpacedPoints(80);
  const nearPath = (p, r) => pathSamples.some(q => q.distanceTo(p) < r);

  // --- Orollar (End stone ustunlaridan) ---
  const islands = [];
  function island(cx, cy, cz, radius, opts = {}) {
    const cell = mobile ? 2 : 1;
    const group = new THREE.Group(); group.position.set(cx, cy, cz);
    const cols = [];
    for (let x = -radius; x <= radius; x += cell) for (let z = -radius; z <= radius; z += cell) {
      const d = Math.hypot(x, z) / radius + (R() - 0.5) * 0.16;
      if (d > 1) continue;
      const depth = Math.max(cell, Math.round(Math.pow(1 - d, 0.85) * radius * (opts.depth || 0.55) + R() * 2));
      const bump = R() < 0.12 ? cell : 0;
      cols.push([x, bump, z, depth]);
    }
    const mesh = new THREE.InstancedMesh(unitBox, mats.endstone, cols.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), col = new THREE.Color();
    cols.forEach(([x, top, z, depth], i) => {
      p.set(x, top - depth / 2 + cell / 2, z); s.set(cell, depth, cell);
      mesh.setMatrixAt(i, m.compose(p, q, s));
      mesh.setColorAt(i, col.setScalar(0.82 + R() * 0.18));
    });
    group.add(mesh);
    scene.add(group);
    islands.push({ group, base: cy, phase: R() * 6.28, amp: opts.amp || 0.6 });
    return group;
  }

  function pillar(parent, x, z, h, w = 3) {
    const t = tex.obsidian.clone(); t.repeat.set(1, h / w); t.needsUpdate = true;
    const mat = new Lambert({ map: t, color: 0xb9a6d6 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), mat);
    mesh.position.set(x, h / 2, z); parent.add(mesh);
    const top = crystalShape(0.9, 0xff8fe0);
    top.position.set(x, h + 2.2, z); parent.add(top); spinners.push({ obj: top, speed: 0.6 });
    const g = glow(7, 0.55); g.position.copy(top.position); parent.add(g);
    return mesh;
  }

  // --- Binafsha kristallar: qirralari yaltiraydi ---
  const spinners = [], edgeMats = [];
  const crystalGeo = new THREE.OctahedronGeometry(1, 0);
  const crystalEdges = new THREE.EdgesGeometry(crystalGeo);
  function crystalShape(scale, edgeColor = 0xffb6f2) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x7a2ed6, emissive: 0x4a1490, emissiveIntensity: 0.7, roughness: 0.22, metalness: 0.15, flatShading: true, transparent: true, opacity: 0.92 });
    const shards = [[0, 0, 0, 1, 2.8, 0], [0.9, -0.6, 0.2, 0.55, 1.7, 0.5], [-0.8, -0.8, -0.1, 0.5, 1.4, -0.6]];
    const em = new THREE.LineBasicMaterial({ color: edgeColor, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    edgeMats.push(em);
    for (const [x, y, z, w, h, tilt] of shards) {
      const m = new THREE.Mesh(crystalGeo, mat); m.scale.set(w * 0.7, h, w * 0.7); m.position.set(x, y, z); m.rotation.z = tilt;
      const e = new THREE.LineSegments(crystalEdges, em); m.add(e);
      g.add(m);
    }
    g.scale.setScalar(scale);
    return g;
  }
  const crystalSpots = [
    [9.2, 1.8, 15.5, 1.15],   // yo‘lga eng yaqin kristall (Yangi videolar)
    [-15, 4, 52, 1.6], [16, -2, 50, 1.4], [-12, -3.5, 24, 1.1], [18, 7, 2, 1.5],
    [-22, 9, -4, 1.3], [-41, -4, 39, 1.3], [-50, 10, 6, 1.2], [-66, -1, 31, 1.4], [26, -5, 28, 1.2]
  ];
  const crystals = [];
  crystalSpots.slice(0, mobile ? 6 : crystalSpots.length).forEach(([x, y, z, s], i) => {
    const c = crystalShape(s); c.position.set(x, y, z); c.rotation.set(R() * 0.4, R() * 6, R() * 0.4);
    const g = glow(s * 7, 0.45); c.add(g);
    scene.add(c);
    crystals.push({ obj: c, y, speed: 0.12 + R() * 0.12, phase: R() * 6 });
  });

  // --- Suzuvchi Minecraft bloklari ---
  const floaters = [];
  const blockTypes = ['obsidian', 'endstone', 'purpur', 'crying'];
  const blockCount = mobile ? 14 : 34;
  const perType = blockTypes.map(k => new THREE.InstancedMesh(unitBox, mats[k], Math.ceil(blockCount / blockTypes.length)));
  const used = blockTypes.map(() => 0);
  for (let tries = 0; floaters.length < blockCount && tries < 2000; tries++) {
    const p = v((R() - 0.5) * 140 - 20, (R() - 0.5) * 34, (R() - 0.5) * 120 + 5);
    if (nearPath(p, 9)) continue;
    const type = floaters.length % blockTypes.length;
    floaters.push({ type, index: used[type]++, p, s: 1.2 + R() * 1.8, rot: v(R() * 6, R() * 6, R() * 6), spin: v((R() - .5) * .4, (R() - .5) * .5, (R() - .5) * .4), phase: R() * 6 });
  }
  perType.forEach((mesh, i) => { mesh.count = used[i]; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh); });

  // --- Uzoqdagi End orollari va obsidian ustunlar ---
  const main = island(0, -8, -95, mobile ? 18 : 22, { amp: 0.4 });
  const ring = mobile ? 5 : 8;
  for (let i = 0; i < ring; i++) {
    const a = i / ring * Math.PI * 2 + 0.3;
    pillar(main, Math.cos(a) * 13, Math.sin(a) * 13, 12 + Math.floor(R() * 16));
  }
  island(-44, -4, -62, 8);
  island(40, 5, -72, 7);
  island(58, -9, -28, 6);
  if (!mobile) island(-18, 14, -120, 6, { amp: 0.8 });

  // --- Yashirin orol + binafsha portal (haqida va footer) ---
  const hidden = island(-86, -3, 16, mobile ? 9 : 11, { amp: 0.35, depth: 0.7 });
  pillar(hidden, -5, -7, 14, 2);
  for (let i = 0; i < (mobile ? 3 : 6); i++) { // xorus o‘simliklari
    const h = 2 + Math.floor(R() * 4), x = (R() - .5) * 12, z = (R() - .5) * 12;
    for (let k = 0; k < h; k++) { const b = new THREE.Mesh(unitBox, mats.purpur); b.scale.setScalar(0.8); b.position.set(x, 1 + k * 0.8, z); hidden.add(b); }
  }
  const portal = new THREE.Group();
  const frameW = 6, frameH = 8;
  for (let y = 0; y < frameH; y++) for (let z = 0; z < frameW; z++) {
    if (y > 0 && y < frameH - 1 && z > 0 && z < frameW - 1) continue;
    const b = new THREE.Mesh(unitBox, mats.obsidian); b.position.set(0, y + 0.5, z - frameW / 2 + 0.5); portal.add(b);
  }
  const portalMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } }, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform float uTime;varying vec2 vUv;
      void main(){vec2 p=vUv-.5;p.x*=.62;float r=length(p);float a=atan(p.y,p.x);
      float sw=sin(a*3.+r*20.-uTime*1.6)*.5+.5;
      float n=sin((vUv.y+uTime*.12)*38.+sin(vUv.x*22.+uTime))*.5+.5;
      vec3 c=mix(vec3(.22,.04,.48),vec3(.82,.42,1.),sw*.65+n*.35);
      c+=vec3(1.,.72,.96)*pow(max(0.,1.-r*1.7),3.)*.7;
      gl_FragColor=vec4(c,.93);}`
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(frameW - 2, frameH - 2), portalMat);
  plane.rotation.y = Math.PI / 2; plane.position.set(0, frameH / 2, 0);
  portal.add(plane);
  const pg = glow(18, 0.6); pg.position.set(0.6, frameH / 2, 0); portal.add(pg);
  const portalLight = new THREE.PointLight(0xc062ff, 160, 45, 1.6); portalLight.position.set(3, frameH / 2, 0); portal.add(portalLight);
  portal.position.set(4, 0.5, -2);
  hidden.add(portal);

  // --- Yulduzlar / End zarralari ---
  const starCount = mobile ? 450 : 1300;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 170 + R() * 160, th = R() * Math.PI * 2, ph = Math.acos(2 * R() - 1);
    starPos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.6, r * Math.sin(ph) * Math.sin(th)], i * 3);
  }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xf3b6ff, size: mobile ? 1.6 : 1.8, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
  scene.add(stars);

  // --- Harakatlanuvchi 3D Endermanlar (kameraga biriktirilgan, scroll bilan parallaks) ---
  scene.add(camera);
  const endermen = [];
  const enderURL = self?.dataset.enderman || '/enderman.png';
  const enderSpots = mobile
    ? [{ side: -1, dist: 7.5, height: 3.4, travel: 2.2, turn: 0.55, edge: 0.5, drop: 0.2 }]
    : [{ side: -1, dist: 7, height: 3.3, travel: 2.2, turn: 0.55, edge: 0.95, drop: 0.22 }, { side: 1, dist: 17, height: 4.4, travel: 2.0, turn: -0.5, edge: 2.0, drop: 0.1 }];
  const pixelDot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(2, 2, 4, 4); g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(1, 3, 6, 2); g.fillRect(3, 1, 2, 6);
    const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t;
  })();
  (async () => {
    const img = new Image(); img.src = enderURL; await img.decode();
    const W = img.width, H = img.height;
    const base = document.createElement('canvas'); base.width = W; base.height = H;
    const bg = base.getContext('2d'); bg.drawImage(img, 0, 0);
    const glowC = document.createElement('canvas'); glowC.width = W; glowC.height = H;
    const gg = glowC.getContext('2d'); gg.fillStyle = '#000'; gg.fillRect(0, 0, W, H);
    // Yuz old tomonidagi och piksellar — ko‘zlar: binafsha rangga bo‘yab, yaltiroq qilamiz.
    const face = bg.getImageData(8, 8, 8, 8);
    for (let i = 0; i < 64; i++) {
      const r = face.data[i * 4], g = face.data[i * 4 + 1], b = face.data[i * 4 + 2];
      if (r + g + b > 450) {
        const x = 8 + (i % 8), y = 8 + Math.floor(i / 8);
        bg.fillStyle = '#e48cff'; bg.fillRect(x, y, 1, 1);
        gg.fillStyle = '#ffffff'; gg.fillRect(x, y, 1, 1);
      }
    }
    const mk = c => { const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t; };
    const map = mk(base), emissiveMap = mk(glowC);
    for (const spot of enderSpots) {
      // Teksturadagi naqsh ko‘rinsin: rangni biroz yorqinlashtiramiz, ko‘zlar o‘zi yaltiraydi.
      const mat = new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xe07bff, emissiveIntensity: 1.6, color: new THREE.Color(2.3, 2.0, 2.7), roughness: 0.85, metalness: 0, fog: false });
      const part = (w, h, d, u, v) => new THREE.Mesh(mcBox(THREE, w, h, d, u, v, 0, W, H), mat);
      const model = new THREE.Group();
      const headPivot = new THREE.Group(); headPivot.position.y = 42;
      const head = part(8, 8, 8, 0, 0); head.position.y = 4; headPivot.add(head);
      const body = part(8, 12, 4, 32, 16); body.position.y = 36;
      const armL = new THREE.Group(), armR = new THREE.Group();
      armR.position.set(-5, 41, 0); armL.position.set(5, 41, 0);
      const a1 = part(2, 30, 2, 56, 0); a1.position.y = -14; armR.add(a1);
      const a2 = part(2, 30, 2, 56, 0); a2.position.y = -14; armL.add(a2);
      const legR = part(2, 30, 2, 56, 0); legR.position.set(-2, 15, 0);
      const legL = part(2, 30, 2, 56, 0); legL.position.set(2, 15, 0);
      armR.rotation.set(-0.12, 0, -0.05); armL.rotation.set(-0.12, 0, 0.05);
      headPivot.rotation.x = 0.1;
      model.add(headPivot, body, armL, armR, legL, legR);
      const s = spot.height / 50; model.scale.setScalar(s); model.position.y = -spot.height / 2;
      const holder = new THREE.Group(); holder.add(model);
      // Orqasidagi yumshoq binafsha nur va old tomondan pushti yorug‘lik — siluet aniq ko‘rinadi.
      const halo = glow(spot.height * 1.25, 0.32); halo.position.set(0, spot.height * 0.12, -0.6); holder.add(halo);
      const key = new THREE.PointLight(0xd68bff, 9, spot.height * 2.2, 1.4); key.position.set(-spot.side * 1.6, spot.height * 0.35, 1.8); holder.add(key);
      const rim = new THREE.PointLight(0x5fd8ff, 5, spot.height * 2, 1.4); rim.position.set(spot.side * 1.2, spot.height * 0.2, -1.4); holder.add(rim);
      // Yonidan suzib o‘tadigan binafsha zarralar
      const n = mobile ? 10 : 18, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), seeds = [];
      const tint = [new THREE.Color(0xc77dff), new THREE.Color(0xff8ae2), new THREE.Color(0x8f6bff)];
      for (let i = 0; i < n; i++) {
        seeds.push({ r: 0.6 + R() * 0.9, a: R() * 6.28, y: (R() - 0.5) * spot.height, v: 0.2 + R() * 0.3, w: (R() - 0.5) * 1.2, ph: R() * 6 });
        tint[i % 3].toArray(col, i * 3);
      }
      const pgeo = new THREE.BufferGeometry(); pgeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pgeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const dots = new THREE.Points(pgeo, new THREE.PointsMaterial({ map: pixelDot, vertexColors: true, size: mobile ? 0.16 : 0.14, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      holder.add(dots);
      camera.add(holder);
      endermen.push({ spot, holder, headPivot, armL, armR, mat, seeds, pos, pgeo, phase: R() * 10 });
    }
  })().catch(() => {});
  let pageP = 0;
  function animateEndermen(time, dt) {
    if (!endermen.length) return;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const target = Math.min(1, Math.max(0, scrollY / max));
    pageP += (target - pageP) * (1 - Math.exp(-dt * 6));
    const tanH = Math.tan(camera.fov * Math.PI / 360);
    for (const e of endermen) {
      const { spot } = e, halfH = spot.dist * tanH, halfW = halfH * camera.aspect;
      // Yaqindagisi ko‘proq, uzoqdagisi kamroq siljiydi.
      // Kontent (min(1200px, 92%)) chetidagi bo‘sh joyning o‘rtasiga qo‘yamiz.
      const vw = innerWidth || 1, gut = Math.max((vw - Math.min(1200, vw * 0.92)) / 2 / vw, 0.06);
      e.holder.position.set(spot.side * (1 - gut) * halfW + spot.side * pageP * 0.4 * spot.travel / 3,
        (0.5 - pageP) * spot.travel * 1.4 - halfH * spot.drop, -spot.dist);
      e.holder.rotation.y = -spot.side * (0.45 + pageP * 0.35);
      // Vaqti-vaqti bilan boshini sal buradi
      const c = (time + e.phase) % 7, k = c < 1.8 ? Math.sin(Math.PI * c / 1.8) : 0;
      e.headPivot.rotation.y = spot.turn * k * (Math.floor((time + e.phase) / 7) % 2 ? 1 : -1);
      e.headPivot.rotation.x = 0.1 - 0.06 * k;
      e.armL.rotation.x = -0.12 + Math.sin(time * 0.9 + e.phase) * 0.07; e.armR.rotation.x = -0.12 - Math.sin(time * 0.9 + e.phase) * 0.07;
      e.mat.emissiveIntensity = 1.25 + Math.sin(time * 1.8 + e.phase) * 0.55;
      const top = spot.height * 0.6;
      e.seeds.forEach((p, i) => {
        p.y += dt * p.v; p.a += dt * p.w; if (p.y > top) p.y = -top;
        e.pos[i * 3] = Math.cos(p.a) * p.r;
        e.pos[i * 3 + 1] = p.y + Math.sin(time * 1.3 + p.ph) * 0.08;
        e.pos[i * 3 + 2] = Math.sin(p.a) * p.r * 0.6;
      });
      e.holder.children[0].position.y = -spot.height / 2 + Math.sin(time * 0.8 + e.phase) * 0.06;
      e.pgeo.attributes.position.needsUpdate = true;
    }
  }

  // --- Scroll → kamera bog‘lanishi ---
  let anchors = [0, 1, 2, 3];
  function measure() {
    const max = Math.max(3, document.documentElement.scrollHeight - innerHeight);
    const at = sel => { const el = document.querySelector(sel); return el && el.offsetParent !== null ? el.getBoundingClientRect().top + scrollY - innerHeight * 0.3 : null; };
    const a1 = at('main .row') ?? at('#cards');
    const a2 = at('main .about') ?? (a1 != null ? (a1 + max) / 2 : null);
    const raw = [0, a1 ?? max / 3, a2 ?? max * 2 / 3, max];
    for (let k = 1; k < 3; k++) raw[k] = Math.min(Math.max(raw[k], raw[k - 1] + 1), max - (3 - k));
    anchors = raw;
  }
  function scrollT() {
    if (reduced) return 0;
    const y = Math.min(Math.max(scrollY, 0), anchors[3]);
    for (let k = 0; k < 3; k++) if (y <= anchors[k + 1]) return k + smooth((y - anchors[k]) / Math.max(1, anchors[k + 1] - anchors[k]));
    return 3;
  }
  measure();
  new ResizeObserver(measure).observe(document.body);

  let tCur = scrollT(), tTarget = tCur;
  const look = new THREE.Vector3();
  function placeCamera(time) {
    const u = tCur / 3;
    camera.position.copy(camPath.getPoint(u));
    look.copy(lookPath.getPoint(u));
    if (!reduced) camera.position.y += Math.sin(time * 0.5) * 0.18 * (1 - u * 0.6);
    camera.lookAt(look);
  }

  let width = 0, height = 0;
  function resize(force) {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    if (!w || !h) return;
    if (!force && w === width && Math.abs(h - height) < 140) return; // telefon adres paneli uchun qayta o‘lchamaymiz
    width = w; height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3();
  function animate(time, dt) {
    if (!reduced) {
      for (const c of crystals) { c.obj.rotation.y += dt * c.speed; c.obj.position.y = c.y + Math.sin(time * 0.6 + c.phase) * 0.35; }
      for (const s of spinners) s.obj.rotation.y += dt * s.speed;
      for (const isl of islands) { isl.group.position.y = isl.base + Math.sin(time * 0.35 + isl.phase) * isl.amp; isl.group.rotation.z = Math.sin(time * 0.22 + isl.phase) * 0.012; }
      stars.rotation.y += dt * 0.004;
    }
    for (const f of floaters) {
      e4.set(f.rot.x + f.spin.x * time, f.rot.y + f.spin.y * time, f.rot.z + f.spin.z * time);
      p4.copy(f.p); p4.y += Math.sin(time * 0.5 + f.phase) * 0.7;
      perType[f.type].setMatrixAt(f.index, m4.compose(p4, q4.setFromEuler(e4), s4.setScalar(f.s)));
    }
    perType.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    const pulse = 0.65 + Math.sin(time * 2.2) * 0.3;
    for (const em of edgeMats) em.opacity = pulse;
    portalMat.uniforms.uTime.value = time;
    animateEndermen(time, dt);
  }

  // --- Ishga tushirish / pauza ---
  const paused = new Set();
  let raf = 0, last = 0, clock = 0;
  const minFrame = mobile ? 1000 / 40 : 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < minFrame) return;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; clock += dt;
    tTarget = scrollT();
    tCur += (tTarget - tCur) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(tTarget - tCur) < 1e-4) tCur = tTarget;
    resize();
    animate(clock, dt);
    placeCamera(clock);
    renderer.render(scene, camera);
  }
  function renderOnce() { resize(true); tCur = tTarget = scrollT(); animate(clock, 0); placeCamera(clock); renderer.render(scene, camera); }
  function start() { if (raf || paused.size || reduced || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { cancelAnimationFrame(raf); raf = 0; }
  const api = {
    pause(reason) { paused.add(reason); stop(); },
    resume(reason) { paused.delete(reason); start(); },
    endermen: () => endermen.map(e => ({ pos: e.holder.position.toArray().map(n => +n.toFixed(2)), head: +e.headPivot.rotation.y.toFixed(2), glow: +e.mat.emissiveIntensity.toFixed(2) })),
    state: () => ({ t: +tCur.toFixed(3), target: +tTarget.toFixed(3), running: !!raf, paused: [...paused], camera: camera.position.toArray().map(n => +n.toFixed(2)), look: look.toArray().map(n => +n.toFixed(2)), mobile, reduced, hidden: document.hidden, objects: { crystals: crystals.length, blocks: floaters.length, stars: starCount }, pixelRatio: renderer.getPixelRatio() })
  };
  window.EnderWorld = Object.assign(window.EnderWorld || {}, api);

  // Ochiq dialog (video yoki profil) bo‘lsa — fon to‘xtaydi.
  const dialogs = [...document.querySelectorAll('dialog')];
  const syncDialogs = () => { if (dialogs.some(d => d.open)) api.pause('dialog'); else api.resume('dialog'); };
  const mo = new MutationObserver(syncDialogs);
  dialogs.forEach(d => mo.observe(d, { attributes: true, attributeFilter: ['open'] }));
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : start());
  addEventListener('resize', () => { if (reduced) renderOnce(); });
  // rAF to‘xtatilgan (fon yorlig‘i, tejamkor rejim) bo‘lsa ham scroll paytida kadr yangilanadi.
  addEventListener('scroll', () => { if (!raf && !paused.size) renderOnce(); }, { passive: true });


  renderOnce();
  root.classList.add('webgl-on');
  start();
  syncDialogs();
  start();

  // 3D skin modeli uchun o‘sha three.js nusxasidan foydalanamiz.
  window.EnderWorld.skin = stage => skinViewer(THREE, stage);
}


// Minecraft teksturasi bo‘yicha quti: (u,v) — qism boshi, w×h×d — o‘lcham, tw×th — tekstura o‘lchami.
function mcBox(THREE, w, h, d, u, v, inflate, tw = 64, th = 64) {
  const geo = new THREE.BoxGeometry(w + inflate * 2, h + inflate * 2, d + inflate * 2);
  const rects = [
    [u + d + w, v + d, d, h], [u, v + d, d, h], [u + d, v, w, d],
    [u + d + w, v, w, d], [u + d, v + d, w, h], [u + 2 * d + w, v + d, w, h]
  ];
  const uv = geo.attributes.uv;
  rects.forEach(([x, y, rw, rh], f) => {
    const u0 = x / tw, u1 = (x + rw) / tw, v1 = 1 - y / th, v0 = 1 - (y + rh) / th;
    uv.setXY(f * 4, u0, v1); uv.setXY(f * 4 + 1, u1, v1); uv.setXY(f * 4 + 2, u0, v0); uv.setXY(f * 4 + 3, u1, v0);
  });
  uv.needsUpdate = true;
  return geo;
}

// ---------------- 3D Minecraft skin ----------------
function skinViewer(THREE, stage) {
  const canvas = document.createElement('canvas');
  canvas.className = 'skin3d'; canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { canvas.remove(); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 300);
  camera.position.set(0, 19, 74); camera.lookAt(0, 16.5, 0);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7a4f96, 2.4));
  const key = new THREE.DirectionalLight(0xffeaf8, 1.8); key.position.set(25, 35, 45); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc27bff, 1.4); rim.position.set(-30, 20, -30); scene.add(rim);

  const texture = new THREE.TextureLoader().load(stage.dataset.skin || '/skin.png', () => draw());
  texture.magFilter = THREE.NearestFilter; texture.minFilter = THREE.NearestFilter; texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  const baseMat = new THREE.MeshLambertMaterial({ map: texture });
  const outerMat = new THREE.MeshLambertMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide });

  // Minecraft skin joylashuvi: (u,v) — qism boshlanishi, w×h×d — o‘lcham.
  const box = (w, h, d, u, v, inflate, mat) => new THREE.Mesh(mcBox(THREE, w, h, d, u, v, inflate), mat);
  function limb(w, h, d, base, outer, inflate) {
    const g = new THREE.Group();
    g.add(box(w, h, d, base[0], base[1], 0, baseMat));
    g.add(box(w, h, d, outer[0], outer[1], inflate, outerMat));
    return g;
  }
  const arm = Number(stage.dataset.arm) === 3 ? 3 : 4;
  const model = new THREE.Group();
  const headPivot = new THREE.Group(); headPivot.position.set(0, 24, 0);
  const head = limb(8, 8, 8, [0, 0], [32, 0], 0.5); head.position.y = 4; headPivot.add(head);
  const body = limb(8, 12, 4, [16, 16], [16, 32], 0.25); body.position.y = 18;
  const rightArmPivot = new THREE.Group(); rightArmPivot.position.set(-4 - arm / 2 + 1, 22, 0);
  const rightArm = limb(arm, 12, 4, [40, 16], [40, 32], 0.25); rightArm.position.set(-1, -4, 0); rightArmPivot.add(rightArm);
  const leftArmPivot = new THREE.Group(); leftArmPivot.position.set(4 + arm / 2 - 1, 22, 0);
  const leftArm = limb(arm, 12, 4, [32, 48], [48, 48], 0.25); leftArm.position.set(1, -4, 0); leftArmPivot.add(leftArm);
  const rightLeg = limb(4, 12, 4, [0, 16], [0, 32], 0.25); rightLeg.position.set(-2, 6, 0);
  const leftLeg = limb(4, 12, 4, [16, 48], [0, 48], 0.25); leftLeg.position.set(2, 6, 0);
  model.add(headPivot, body, rightArmPivot, leftArmPivot, rightLeg, leftLeg);
  model.rotation.y = 0.32;
  scene.add(model);

  let raf = 0, t0 = 0, lastPose = null;
  function size() {
    const w = stage.clientWidth || 340, h = stage.clientHeight || 380;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function pose(t) {
    const p = window.EnderPose ? window.EnderPose(t) : { raise: 0, wave: 0 };
    // Qo‘l yelkadan yon tomonga ko‘tariladi, tepada ikki marta silkitadi.
    rightArmPivot.rotation.set(-0.28 * p.raise, 0, -(p.raise * 2.6 + p.wave * 0.36));
    headPivot.rotation.set(-0.04 * p.raise, 0.08 * p.raise, p.raise * 0.17 + p.wave * 0.03);
    leftArmPivot.rotation.z = 0.05 + Math.sin(t * 1.6) * 0.02;
    model.position.y = Math.sin(t * 1.6) * 0.15;
    lastPose = { t: +t.toFixed(2), raise: +p.raise.toFixed(3), wave: +p.wave.toFixed(3), armDeg: Math.round(-rightArmPivot.rotation.z * 180 / Math.PI), headDeg: +(headPivot.rotation.z * 180 / Math.PI).toFixed(1) };
  }
  function draw() { renderer.render(scene, camera); }
  function loop(now) { raf = requestAnimationFrame(loop); pose((now - t0) / 1000); draw(); }
  return {
    start() { this.stop(); size(); t0 = performance.now(); pose(0); draw(); raf = requestAnimationFrame(loop); },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    running: () => !!raf,
    state: () => ({ running: !!raf, ...lastPose })
  };
}

main().catch(() => root.classList.add('no-webgl'));
