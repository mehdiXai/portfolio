import * as THREE from 'three';
import { K1 } from './features.js';

// World layout: the network runs along +x, each layer a stack of square maps
// facing the camera (which sits on the -x side).
export const LAYERS = [
  { key: 'input', x: -14 },
  { key: 'conv1', x: -8 },
  { key: 'pool1', x: -3 },
  { key: 'conv2', x: 2 },
  { key: 'pool2', x: 7 },
  { key: 'flat', x: 10.4 },
  { key: 'dense', x: 12.8 },
  { key: 'out', x: 15.4 },
];
const X = Object.fromEntries(LAYERS.map((l) => [l.key, l.x]));
export const PROJECT_MAPS = [0, 3, 6, 9, 12, 15];
const CONV2_GAP = 0.24;

export function conv2MapX(i) { return X.conv2 + (i - 7.5) * CONV2_GAP; }

export function createNetwork({ canvas, labels, feats, colors, getLang, onOutput, state: given }) {
  const C = Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, new THREE.Color().setRGB(v[0] / 255, v[1] / 255, v[2] / 255, THREE.SRGBColorSpace)]));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.paper, 18, 46);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.1, 200);

  // A rebuilt network (on a theme change) keeps the camera state it is handed.
  const state = given || { px: -22, py: 0.8, pz: 4, tx: -14, ty: 0, tz: 0, fp: 0, focus: -1, build: 1, offset: 0 };
  const added = [];
  const own = (el) => { added.push(el); labels.append(el); };
  const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const lineMat = (color, opacity = 1) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });

  const groups = {};
  const pickables = [];
  const layerLabels = [];

  // A stack of maps: planes facing -x, spaced along x.
  function stack(key, canvases, size, gap, describe) {
    const g = new THREE.Group();
    g.position.x = X[key];
    const geo = new THREE.PlaneGeometry(size, size);
    const edge = new THREE.EdgesGeometry(geo);
    const maps = canvases.map((cv, i) => {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex(cv), transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.y = -Math.PI / 2;
      m.position.x = (i - (canvases.length - 1) / 2) * gap;
      m.renderOrder = 10 - i;
      const frame = new THREE.LineSegments(edge, lineMat(C.rule2, 0.9));
      m.add(frame);
      m.userData = { key, i, frame, describe: () => describe(i), base: m.position.clone() };
      g.add(m);
      pickables.push(m);
      return m;
    });
    scene.add(g);
    groups[key] = g;
    return { g, maps, size };
  }

  const S = feats.shapes;
  const L = getLang;
  const input = stack('input', [feats.input.photo, ...feats.input.channels], 5, 0.32, (i) =>
    i === 0 ? (L() === 'fr' ? 'Photo d’entrée, 224 × 224' : 'Input photo, 224 × 224') : ['R', 'G', 'B'].map((c) => (L() === 'fr' ? `Canal ${c}` : `${c} channel`))[i - 1]);
  input.maps.forEach((m, i) => { if (i > 0) m.material.opacity = 0.75; });
  const conv1 = stack('conv1', feats.conv1, 4.2, 0.34, (i) => `${L() === 'fr' ? 'Filtre' : 'Filter'} ${i + 1}: ${K1[i][L()]}`);
  const pool1 = stack('pool1', feats.pool1, 2.6, 0.3, (i) => (L() === 'fr' ? `Max 2 × 2 de la carte ${i + 1}` : `2 × 2 max of map ${i + 1}`));
  const conv2 = stack('conv2', feats.conv2, 2.3, CONV2_GAP, (i) => (L() === 'fr' ? `Filtre ${i + 1}, poids aléatoires` : `Filter ${i + 1}, random weights`));
  const pool2 = stack('pool2', feats.pool2, 1.3, 0.17, (i) => (L() === 'fr' ? `Max 2 × 2 de la carte ${i + 1}` : `2 × 2 max of map ${i + 1}`));

  // Flatten, dense and output as instanced cells.
  function column(key, values, geo, spread, scale) {
    const g = new THREE.Group();
    g.position.x = X[key];
    const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 }), values.length);
    const d = new THREE.Object3D(), col = new THREE.Color();
    const pts = values.map((v, i) => {
      const y = values.length === 1 ? 0 : (0.5 - i / (values.length - 1)) * spread;
      d.position.set(0, y, 0); d.scale.setScalar(scale(v)); d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      const top = Math.max(...values) || 1, s = key === 'out' ? 0.45 + 0.55 * (v / top) : v;
      mesh.setColorAt(i, col.copy(C.paper3).lerp(C.accent2, Math.min(1, s * 1.4)).lerp(C.ink, Math.max(0, s - 0.6)));
      return new THREE.Vector3(X[key], y, 0);
    });
    g.add(mesh);
    scene.add(g);
    groups[key] = g;
    return { g, mesh, pts };
  }
  const flat = column('flat', feats.flat, new THREE.BoxGeometry(0.09, 0.07, 0.09), 6.2, () => 1);
  const dense = column('dense', feats.dense, new THREE.SphereGeometry(0.1, 16, 12), 5, (v) => 0.8 + v * 0.6);
  const out = column('out', feats.out, new THREE.SphereGeometry(0.26, 24, 16), 2.7, () => 1);
  out.mesh.userData = { key: 'out' };

  // Fans of connections, each lit as the forward pass reaches it.
  const fans = [];
  function fan(from, to, start, opacity = 0.18) {
    const pos = [];
    from.forEach((a) => to.forEach((b) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z)));
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const line = new THREE.LineSegments(geo, lineMat(C.rule2, opacity));
    scene.add(line);
    // Pulses: one point per pair, travelling with the scroll.
    const n = pos.length / 6;
    const pp = new Float32Array(n * 3);
    const pgeo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const pulses = new THREE.Points(pgeo, new THREE.PointsMaterial({ color: C.accent, size: 0.07, transparent: true, depthWrite: false }));
    pulses.visible = false;
    scene.add(pulses);
    fans.push({ line, pos, pulses, pp, start, base: opacity });
  }
  const p2Back = new THREE.Vector3(X.pool2 + 1.3, 0, 0);
  fan([p2Back], flat.pts, 4.4, 0.35);
  fan(flat.pts.filter((_, i) => i % 4 === 0), dense.pts, 5.2, 0.12);
  fan(dense.pts, out.pts, 6.2, 0.22);

  // Sliding kernel windows: a square on the source map with lines to one point on the next layer.
  const windows = [];
  function kernelWindow(src, dst, start, k) {
    const sq = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([0, 1, 2, 3].map(() => new THREE.Vector3())), lineMat(C.accent, 1));
    const rays = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(24), 3)), lineMat(C.accent, 0.55));
    const dot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: C.accent, side: THREE.DoubleSide }));
    dot.rotation.y = -Math.PI / 2;
    scene.add(sq, rays, dot);
    windows.push({ src, dst, start, k, sq, rays, dot });
  }
  const last = (s) => s.maps[s.maps.length - 1];
  kernelWindow(input.maps[0], conv1.maps[0], 0.15, 0.45);
  kernelWindow(last(conv1), pool1.maps[0], 1.15, 0.38);
  kernelWindow(last(pool1), conv2.maps[0], 2.15, 0.34);
  kernelWindow(last(conv2), pool2.maps[0], 3.15, 0.3);

  const wp = (m) => m.getWorldPosition(new THREE.Vector3());
  function updateWindow(w, fp) {
    const s = fp - w.start;
    const on = s > 0 && s < 1;
    w.sq.visible = w.rays.visible = w.dot.visible = on;
    if (!on) return;
    const rows = 5, row = Math.min(rows - 1, Math.floor(s * rows)), col = (s * rows) % 1;
    const half = w.src.geometry.parameters.width / 2, dh = w.dst.geometry.parameters.width / 2;
    const u = -half + w.k / 2 + col * (2 * half - w.k), v = half - w.k / 2 - (row / (rows - 1)) * (2 * half - w.k);
    const sp = wp(w.src).add(new THREE.Vector3(0.02, 0, 0)), dp = wp(w.dst).add(new THREE.Vector3(-0.02, 0, 0));
    const h = w.k / 2;
    const corners = [[u - h, v - h], [u + h, v - h], [u + h, v + h], [u - h, v + h]].map(([a, b]) => new THREE.Vector3(sp.x, sp.y + b, sp.z + a));
    w.sq.geometry.setFromPoints(corners);
    const tu = (u / half) * (dh - 0.1), tv = (v / half) * (dh - 0.1);
    const target = new THREE.Vector3(dp.x, dp.y + tv, dp.z + tu);
    const arr = w.rays.geometry.attributes.position.array;
    corners.forEach((c, i) => { arr.set([c.x, c.y, c.z, target.x, target.y, target.z], i * 6); });
    w.rays.geometry.attributes.position.needsUpdate = true;
    w.dot.position.copy(target);
    w.dot.scale.setScalar(0.12);
  }

  // Layer captions, projected from 3D into the HTML layer.
  // Each layer is named by the CV section it carries; the layer's own name sits beneath.
  const fr = () => L() === 'fr';
  const SPEC = {
    input: () => [fr() ? 'Profil' : 'Profile', fr() ? 'Entrée' : 'Input', 2.9],
    conv1: () => [fr() ? 'Formation' : 'Education', 'Conv 1', 2.5],
    pool1: () => [fr() ? 'Compétences' : 'Skills', 'Pool 1', 1.7],
    conv2: () => [fr() ? 'Projets' : 'Projects', 'Conv 2', 3],
    pool2: () => [fr() ? 'Expérience' : 'Experience', 'Pool 2', 1.1],
    flat: () => [fr() ? 'Langues' : 'Languages', fr() ? 'Vecteur' : 'Vector', 3.5],
    dense: () => [fr() ? 'Qualités' : 'Soft skills', 'Dense', 2.9],
    out: () => ['Contact', 'Softmax', 1.9],
  };
  LAYERS.forEach((l) => {
    const el = document.createElement('span');
    el.className = 'tag';
    el.setAttribute('aria-hidden', 'true');
    own(el);
    layerLabels.push({ key: l.key, el });
  });
const outNames = () => (L() === 'fr' ? ['E-mail', 'Téléphone', 'LinkedIn', 'CV (PDF)', 'GitHub'] : ['Email', 'Phone', 'LinkedIn', 'CV (PDF)', 'GitHub']);
  const outLabels = out.pts.map((p, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'neuron';
    b.tabIndex = -1;
    b.setAttribute('aria-hidden', 'true');
    b.addEventListener('click', () => onOutput(i));
    own(b);
    return { b, p };
  });
  const tip = document.createElement('span');
  tip.className = 'tip';
  tip.setAttribute('aria-hidden', 'true');
  own(tip);
  function relabel() {
    layerLabels.forEach((l) => {
      const [a, b] = SPEC[l.key]();
      const name = document.createElement('b'), shape = document.createElement('span');
      name.textContent = a; shape.textContent = b;
      l.el.replaceChildren(name, shape);
    });
    outNames().forEach((n, i) => { outLabels[i].b.textContent = n; });
  }
  relabel();

  // Hover: a map lifts and names its filter.
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let hover = null, dirty = true;
  function setHover(m, ev) {
    if (hover && hover !== m) { hover.userData.frame.material.color.copy(C.rule2); }
    hover = m;
    if (m) {
      m.userData.frame.material.color.copy(C.accent);
      tip.textContent = m.userData.describe();
      tip.style.transform = `translate(${ev.clientX + 14}px, ${ev.clientY + 14}px)`;
      tip.classList.add('is-on');
    } else tip.classList.remove('is-on');
    canvas.style.cursor = m ? 'crosshair' : '';
    dirty = true;
  }
  const fine = matchMedia('(pointer: fine)');
  const onMove = (ev) => {
    if (!fine.matches) return;
    if (ev.target.closest('.panel, a, button, .strip, .bar, .chat')) { if (hover) setHover(null); return; }
    mouse.set((ev.clientX / innerWidth) * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    const hit = ray.intersectObjects(pickables, false)[0];
    setHover(hit ? hit.object : null, ev);
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  // Sizing, with the view shifted right on wide screens so the left column holds the text.
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    state.offset = w >= 960 ? -0.2 * w : 0;
    if (state.offset) cam.setViewOffset(w, h, state.offset, 0, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix();
    dirty = true;
  }
  addEventListener('resize', resize);
  resize();

  const v = new THREE.Vector3();
  function place(el, p, dy = 0) {
    v.copy(p).project(cam);
    const sx = (v.x * 0.5 + 0.5) * innerWidth, sy = (-v.y * 0.5 + 0.5) * innerHeight + dy;
    // Never under the text column on wide screens, never under the chrome.
    const clearOfText = state.offset ? sx > innerWidth * 0.46 : sy < innerHeight * 0.36;
    const vis = v.z < 1 && clearOfText && sx < innerWidth - 40 && sy > 110 && sy < innerHeight - 80;
    el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
    return vis;
  }

  const last5 = { fp: -1, focus: -9 };
  function render() {
    cam.position.set(state.px, state.py, state.pz);
    cam.lookAt(state.tx, state.ty, state.tz);
    // Labels project with this frame's camera, not the last one (render() updates it too late).
    cam.updateMatrixWorld();
    const fp = state.fp;

    // Feature-map activity: layers ahead of the pass stay dim.
    LAYERS.forEach((l, i) => {
      const g = groups[l.key];
      const reach = Math.min(1, Math.max(0, (fp - i) * 1.6 + 1));
      g.scale.set(1, state.build, state.build);
      g.children.forEach((m) => { if (m.material) m.material.opacity = (m.isInstancedMesh ? 0.35 + 0.6 * reach : (m.userData.i > 0 && l.key === 'input' ? 0.6 : 0.3 + 0.62 * reach)); });
    });

    // Project focus: the chosen conv-2 map rises out of the stack.
    if (state.focus !== last5.focus || fp !== last5.fp) {
      conv2.maps.forEach((m, i) => {
        const pi = PROJECT_MAPS.indexOf(i);
        const k = pi >= 0 ? Math.max(0, 1 - Math.abs(state.focus - pi)) : 0;
        m.position.y = k * 1.5;
        m.position.z = k * -0.0;
        m.userData.frame.material.color.copy(k > 0.5 ? C.accent : m === hover ? C.accent : C.rule2);
      });
    }

    windows.forEach((w) => updateWindow(w, fp));
    fans.forEach((f) => {
      const s = Math.min(1, Math.max(0, fp - f.start));
      f.line.material.color.copy(C.rule2).lerp(C.accent, s);
      f.line.material.opacity = f.base + s * 0.25;
      f.pulses.visible = s > 0 && s < 1;
      if (f.pulses.visible) {
        for (let i = 0, n = f.pos.length / 6; i < n; i++) {
          const o = i * 6;
          f.pp[i * 3] = f.pos[o] + (f.pos[o + 3] - f.pos[o]) * s;
          f.pp[i * 3 + 1] = f.pos[o + 1] + (f.pos[o + 4] - f.pos[o + 1]) * s;
          f.pp[i * 3 + 2] = f.pos[o + 2] + (f.pos[o + 5] - f.pos[o + 2]) * s;
        }
        f.pulses.geometry.attributes.position.needsUpdate = true;
      }
    });

    layerLabels.forEach((l) => {
      const g = groups[l.key];
      const [, , lift] = SPEC[l.key]();
      const vis = place(l.el, new THREE.Vector3(g.position.x, lift, 0), -6);
      const i = LAYERS.findIndex((x) => x.key === l.key);
      const near = Math.abs(fp - i) < 1.6 || fp > 7.2;
      l.el.classList.toggle('is-on', vis && near);
      l.el.classList.toggle('is-now', Math.round(fp) === i || (l.key === 'flat' && Math.round(fp) === 6 && fp < 6));
    });
    outLabels.forEach(({ b, p }) => {
      const vis = place(b, p, 30);
      b.classList.toggle('is-on', vis && fp > 6.4 && !!state.offset);
    });
    last5.fp = fp; last5.focus = state.focus;
    renderer.render(scene, cam);
  }

  return {
    state,
    groups,
    tick(force) {
      if (force || dirty || state.__changed) { render(); dirty = false; state.__changed = false; }
    },
    invalidate() { dirty = true; },
    relabel() { relabel(); dirty = true; },
    dispose() {
      window.removeEventListener('pointermove', onMove);
      removeEventListener('resize', resize);
      added.forEach((el) => el.remove());
      scene.traverse((o) => {
        o.geometry?.dispose();
        [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); });
      });
      // Hand the shared WebGL context back in its default state for the next renderer.
      renderer.resetState();
      const gl = renderer.getContext();
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      renderer.dispose();
    },
  };
}
