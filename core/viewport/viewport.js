// Three.js viewport: orbit, grid, dimensions, fit/reset, explode, layers, isolate, selection.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mat } from '../schema/materials.js';
import { bounds } from '../geometry/parts.js';

const D2R = Math.PI / 180;

// Rebar as a tube along its (arc-sampled) polyline, centred on p.pos so explode/selection work like other parts.
function barGeometry(p) {
  const pts = p.path.map((q) => new THREE.Vector3(q[0] - p.pos[0], q[1] - p.pos[1], q[2] - p.pos[2]));
  const curve = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) if (pts[i].distanceToSquared(pts[i - 1]) > 1e-6) curve.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  return new THREE.TubeGeometry(curve, Math.max(2, (pts.length - 1) * 2), p.dia / 2, 6, false);
}

// Build a Group from parts[] (shared by viewport and GLB export).
export function buildObject(parts, { edges = true } = {}) {
  const root = new THREE.Group();
  for (const p of parts) {
    const m = mat(p.material);
    const geo = p.shape === 'bar' ? barGeometry(p) : p.shape === 'cyl' ? new THREE.CylinderGeometry(p.w / 2, p.w / 2, p.h, 28) : new THREE.BoxGeometry(p.w, p.h, p.d);
    const mt = new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.75, metalness: m.kind === 'linear' ? 0.5 : 0.05, transparent: !!m.alpha, opacity: m.alpha || 1 });
    const mesh = new THREE.Mesh(geo, mt);
    mesh.name = p.name;
    mesh.userData.part = p;
    mesh.position.set(...p.pos);
    mesh.rotation.set(p.rot[0] * D2R, p.rot[1] * D2R, p.rot[2] * D2R, 'XYZ');
    if (edges && p.shape !== 'bar') {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0x1c2329, transparent: true, opacity: 0.35 }));
      e.userData.edge = true;
      mesh.add(e);
    }
    root.add(mesh);
  }
  return root;
}

const stub = () => ({ stub: true, setParts() {}, fit() {}, reset() {}, setExplode() {}, setTool() {}, setDims() {}, setGrid() {}, setLayer() {}, isolate() {}, onSelect() {}, stats: () => ({ total: 0, visible: 0 }), resize() {}, clearSelection() {}, selected: () => null });

export function createViewport(host, dir3d) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (e) {
    host.insertAdjacentHTML('beforeend', '<p class="vp-fallback">WebGL tidak tersedia di peramban ini. Elevasi 2D dan Schedule tetap berfungsi.</p>');
    return stub();
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);
  const labels = document.createElement('div');
  labels.className = 'vp-labels';
  host.appendChild(labels);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f4);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a94a0, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 5, 4);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(35, 1, 1, 100000);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.addEventListener('change', render);
  // SketchUp-style navigation: middle drag orbits (full 360 around), Shift+middle pans, wheel zooms toward the cursor.
  // The active tool (O/H/Z) decides what left drag does; right drag pans.
  controls.mouseButtons = { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN };
  controls.zoomToCursor = true;
  const TOOLS = { orbit: [THREE.MOUSE.ROTATE, 'grab'], pan: [THREE.MOUSE.PAN, 'move'], zoom: [THREE.MOUSE.DOLLY, 'ns-resize'] };
  let tool = 'orbit';

  let obj = null, parts = [], box = null, grid = null, dimGroup = null, dimLabels = [];
  let explode = 0, showDims = true, showGrid = true, isolateId = null, selId = null;
  const layers = new Map();
  const selCbs = [];
  const DEFDIR = new THREE.Vector3(...(dir3d || [1, 0.75, 1.5])).normalize();

  function center() { return new THREE.Vector3(...box.min.map((v, i) => (v + box.max[i]) / 2)); }
  function radius() { return Math.max(1, Math.hypot(...box.size) / 2); }

  function fit(dir) {
    if (!box) return;
    const c = center(), r = radius();
    const d = dir || camera.position.clone().sub(controls.target).normalize();
    if (d.lengthSq() < 1e-6) d.copy(DEFDIR);
    const dist = (r / Math.sin((camera.fov * D2R) / 2)) * 1.05;
    controls.target.copy(c);
    camera.position.copy(c).addScaledVector(d, dist);
    camera.near = dist / 200;
    camera.far = dist * 40;
    camera.updateProjectionMatrix();
    controls.update();
    render();
  }

  function makeGrid() {
    if (grid) scene.remove(grid);
    const r = radius(), step = r > 4000 ? 1000 : r > 800 ? 500 : 100;
    const size = Math.max(2, Math.ceil((r * 4) / step / 2) * 2) * step;
    grid = new THREE.GridHelper(size, size / step, 0x6b7785, 0xc3cad2);
    grid.position.set(center().x, -0.5, center().z);
    grid.visible = showGrid;
    scene.add(grid);
  }

  function makeDims() {
    if (dimGroup) scene.remove(dimGroup);
    labels.innerHTML = '';
    dimLabels = [];
    dimGroup = new THREE.Group();
    const { min, max, size } = box, off = Math.max(...size) * 0.07;
    const defs = [
      [[min[0], min[1], max[2] + off], [max[0], min[1], max[2] + off], size[0]],
      [[min[0] - off, min[1], max[2]], [min[0] - off, max[1], max[2]], size[1]],
      [[max[0] + off, min[1], min[2]], [max[0] + off, min[1], max[2]], size[2]],
    ];
    for (const [a, b, len] of defs) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
      dimGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x0f766e })));
      const el = document.createElement('span');
      el.textContent = `${Math.round(len)} mm`;
      labels.appendChild(el);
      dimLabels.push({ el, at: new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2) });
    }
    dimGroup.visible = showDims;
    labels.style.display = showDims ? '' : 'none';
    scene.add(dimGroup);
  }

  function applyState() {
    if (!obj) return;
    const c = box ? center() : new THREE.Vector3();
    for (const m of obj.children) {
      const p = m.userData.part;
      m.visible = layers.get(p.group) !== false && (!isolateId || p.id === isolateId);
      m.position.set(p.pos[0] + (p.pos[0] - c.x) * explode, p.pos[1] + (p.pos[1] - c.y) * explode, p.pos[2] + (p.pos[2] - c.z) * explode);
      m.material.emissive.setHex(p.id === selId ? 0x0f766e : 0x000000);
      m.material.emissiveIntensity = p.id === selId ? 0.55 : 0;
    }
    render();
  }

  function render() {
    renderer.render(scene, camera);
    if (!showDims) return;
    const w = host.clientWidth, h = host.clientHeight;
    for (const { el, at } of dimLabels) {
      const v = at.clone().project(camera);
      el.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
      el.style.visibility = v.z < 1 ? 'visible' : 'hidden';
    }
  }

  function resize() {
    const w = host.clientWidth || 300, h = host.clientHeight || 300;
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    render();
  }
  new ResizeObserver(resize).observe(host);

  // click selection (ignore drags)
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (tool !== 'orbit' || e.button !== 0 || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4 || !obj) return;
    const r = renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(obj.children.filter((m) => m.visible), false)[0];
    selId = hit ? hit.object.userData.part.id : null;
    applyState();
    selCbs.forEach((cb) => cb(selId ? parts.find((p) => p.id === selId) : null));
  });

  return {
    setParts(next) {
      const first = !obj;
      if (obj) scene.remove(obj);
      parts = next;
      obj = buildObject(parts);
      scene.add(obj);
      box = bounds(parts);
      if (selId && !parts.some((p) => p.id === selId)) selId = null;
      if (isolateId && !parts.some((p) => p.id === isolateId)) isolateId = null;
      makeGrid();
      makeDims();
      applyState();
      if (first) fit(DEFDIR.clone());
    },
    fit: () => fit(),
    setTool(t) {
      if (!TOOLS[t]) return;
      tool = t;
      controls.mouseButtons.LEFT = TOOLS[t][0];
      renderer.domElement.style.cursor = TOOLS[t][1];
    },
    camera, target: controls.target,
    reset: () => { explode = 0; fit(DEFDIR.clone()); applyState(); },
    setExplode(k) { explode = k; applyState(); },
    setDims(v) { showDims = v; if (dimGroup) dimGroup.visible = v; labels.style.display = v ? '' : 'none'; render(); },
    setGrid(v) { showGrid = v; if (grid) grid.visible = v; render(); },
    setLayer(g, v) { layers.set(g, v); applyState(); },
    // Isolate the selected part (or restore all when off / nothing selected). Returns whether isolation is on.
    isolate(on) { isolateId = on && selId ? selId : null; applyState(); return !!isolateId; },
    clearSelection() { selId = null; isolateId = null; applyState(); },
    onSelect(cb) { selCbs.push(cb); },
    selected: () => (selId ? parts.find((p) => p.id === selId) : null),
    stats: () => ({ total: obj ? obj.children.length : 0, visible: obj ? obj.children.filter((m) => m.visible).length : 0 }),
    resize,
  };
}
