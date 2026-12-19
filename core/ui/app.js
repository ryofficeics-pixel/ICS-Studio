// Mounts a module definition into the page: panel + 3D + 2D + schedule + export.
import { defaults, sanitize, allParams } from '../schema/params.js';
import { evaluate } from '../engine/index.js';
import { bounds } from '../geometry/parts.js';
import { nestSheets } from '../schedule/nesting.js';
import { mat } from '../schema/materials.js';
import { scheduleTable, toCSV } from '../schedule/schedule.js';
import { structSchedule, structTables } from '../struct/bbs.js';
import { rabExport } from '../export/rab.js';
import { TB_FIELDS, TB_DEFAULT } from '../export/titleblock.js';
// shortcut: SheetJS and jsPDF load on first export (separate chunks in the web build), single-file dist inlines them
import { viewSVG, sheetSVG, VIEWS, SECTION_VIEWS, SHEETS } from '../elevation/elevation.js';
import { History, store, library } from '../state/state.js';
import { buildPanel, el } from './panel.js';
import { toOBJ, toDXF, toDXF2D, toDAE } from '../export/cad.js';
import { createViewport } from '../viewport/viewport.js';
import { download, partsToGLB } from '../export/export.js';
import { VERSION } from '../version.js';

export function toast(msg, err = false) {
  const t = el('div', { class: 'toast' + (err ? ' err' : ''), role: 'status' }, msg);
  document.body.append(t);
  setTimeout(() => t.remove(), 2800);
}

const fmtN = (v, n = 2) => v.toLocaleString('id-ID', { minimumFractionDigits: n, maximumFractionDigits: n });
async function xlsxMulti(sheets) { const XLSX = await import('xlsx'); const wb = XLSX.utils.book_new(); for (const [n, t] of sheets) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(t), n); return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }); }
async function xlsxBytes(table) { const XLSX = await import('xlsx'); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(table), 'Schedule'); return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }); }
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export function mount(mod, root = document.body) {
  if (mod.kind === 'page') return mod.render(root);
  const key = `ics.${mod.id}.params`;
  let params = sanitize(mod.schema, store.get(key) || defaults(mod.schema));
  const hist = new History(params);
  let parts = [], sch = null, view = mod.defaultView || 'front', sheet = 'ortho', raf = 0;

  const panelHost = el('div');
  const infoHost = el('div', { class: 'info', 'aria-live': 'polite' });
  const vpHost = el('div', { class: 'vp' });
  const elevHost = el('div', { class: 'elev' });
  const schedHost = el('div', { class: 'sched' });
  const structHost = el('div', { class: 'sched', 'data-struct': '' });
  const status = el('div', { class: 'status', 'aria-live': 'polite' });
  const layerHost = el('div', { class: 'layers' });
  const printHost = el('section', { class: 'print-only' });
  const btn = (txt, fn, cls = '', attrs = {}) => el('button', { type: 'button', class: cls, onclick: fn, ...attrs }, txt);

  const undoB = btn('↶ Urung', () => jump(hist.undo()), 'ghost', { title: 'Urung (Ctrl+Z)' });
  const redoB = btn('↷ Ulang', () => jump(hist.redo()), 'ghost', { title: 'Ulang (Ctrl+Y)' });
  const presetSel = el('select', { 'aria-label': 'Preset' }, el('option', { value: '' }, 'Preset…'), mod.presets.map((p, i) => el('option', { value: i }, p.name)));
  presetSel.addEventListener('change', () => {
    const p = mod.presets[presetSel.value];
    presetSel.value = '';
    if (p) setAll(sanitize(mod.schema, { ...defaults(mod.schema), ...p.params }), true);
  });
  const fileIn = el('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  fileIn.addEventListener('change', async () => {
    const f = fileIn.files[0];
    fileIn.value = '';
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d.format !== 'ICS-Studio-Design' || d.module !== mod.id) throw new Error(`Berkas bukan desain ${mod.name}`);
      setAll(sanitize(mod.schema, d.params), true);
      toast('Desain dimuat');
    } catch (e) { toast(`Gagal memuat: ${e.message}`, true); }
  });

  const libSel = el('select', { 'aria-label': 'Desain tersimpan di perangkat ini' });
  const delB = btn('Hapus', () => {
    const n = libSel.value;
    if (n && confirm(`Hapus desain "${n}" dari perangkat ini?`)) { library.remove(mod.id, n) ? toast('Desain dihapus') : toast('Gagal menghapus', true); refreshLib(); }
  }, 'ghost');
  function refreshLib() {
    libSel.replaceChildren(el('option', { value: '' }, 'Buka dari perangkat…'), ...library.list(mod.id).map((n) => el('option', { value: n }, n)));
    delB.disabled = true;
  }
  libSel.addEventListener('change', () => {
    delB.disabled = !libSel.value;
    const p = libSel.value && library.get(mod.id, libSel.value);
    if (p) { setAll(sanitize(mod.schema, p), true); toast(`Dibuka: ${libSel.value}`); }
  });
  refreshLib();
  const saveLocal = () => {
    const n = prompt('Nama desain (disimpan di perangkat ini):', libSel.value || '');
    if (n == null) return;
    if (library.save(mod.id, n, params)) { toast(`Tersimpan di perangkat: ${n.trim()}`); refreshLib(); libSel.value = n.trim().slice(0, 60); delB.disabled = false; }
    else toast('Gagal menyimpan (nama kosong atau penyimpanan browser penuh/diblokir). Pakai "Simpan ke berkas".', true);
  };
  const tbData = { ...TB_DEFAULT, ...(store.get('ics.titleblock') || {}) };
  const tbBox = el('details', { class: 'sheetopt tb' }, el('summary', {}, 'Kop gambar (PDF)'), TB_FIELDS.map(([k, l]) => el('label', {}, l, el('input', { type: 'text', value: tbData[k], maxlength: 60, oninput: (e) => { tbData[k] = e.target.value; store.set('ics.titleblock', tbData); } }))));
  const ortho = () => { const v = SHEETS[sheet].views.filter((x) => VIEWS[x]); return v.length ? v : SHEETS.ortho.views; }; // PDF/DXF 2D draw tampak only; sections go to SVG/print
  const exp = [
    ['Model 3D (GLB)', async () => download(`${slug(mod.name)}.glb`, await partsToGLB(parts), 'model/gltf-binary')],
    ['Gambar 2D (SVG)', () => download(`${slug(mod.name)}-2d.svg`, sheetSVG(parts, mod.name, SHEETS[sheet].views, { axis: mod.sectionAxis }), 'image/svg+xml')],
    ['Cetak', () => { printHost.innerHTML = `<h2>${mod.name} v${VERSION}</h2>${sheetSVG(parts, mod.name, SHEETS[sheet].views, { axis: mod.sectionAxis })}${tableHTML()}`; window.print(); }],
    ['PDF A3 (gambar berskala + schedule)', async () => (await import('../export/pdf.js')).exportPDF(mod, parts, sch, `${slug(mod.name)}.pdf`, ortho(), tbData)],
    ['SketchUp (DAE, berwarna)', () => download(`${slug(mod.name)}.dae`, toDAE(parts, mod.name), 'model/vnd.collada+xml')],
    ['SketchUp (OBJ, tanpa warna)', () => download(`${slug(mod.name)}.obj`, toOBJ(parts, mod.name), 'text/plain')],
    ['AutoCAD (DXF 3D, mm)', () => download(`${slug(mod.name)}.dxf`, toDXF(parts, mod.layer), 'application/dxf')],
    ['AutoCAD (DXF 2D, garis tampak)', () => download(`${slug(mod.name)}-2d.dxf`, toDXF2D(parts, ortho(), mod.name, mod.layer), 'application/dxf')],
    ['Simpan ke berkas (JSON)', () => download(`${slug(mod.name)}-desain.json`, JSON.stringify({ format: 'ICS-Studio-Design', version: 1, module: mod.id, moduleName: mod.name, params, savedAt: new Date().toISOString() }, null, 2), 'application/json')],
    ['Muat dari berkas (JSON)', () => fileIn.click()],
    ['Schedule (CSV)', () => download(`${slug(mod.name)}-schedule.csv`, toCSV(scheduleTable(sch)), 'text/csv;charset=utf-8')],
    ['Schedule (XLSX)', async () => download(`${slug(mod.name)}-schedule.xlsx`, await xlsxBytes(scheduleTable(sch)), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')],
    ...(mod.structural ? [
      ['Struktur: BBS + rekap (XLSX)', async () => { const t = structTables(structSchedule(parts)); download(`${slug(mod.name)}-pembesian.xlsx`, await xlsxMulti([['BBS', t.bbs], ['Rekap diameter', t.rekap], ['Material lain', t.other]]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }],
      ['Struktur: BBS (CSV)', () => download(`${slug(mod.name)}-bbs.csv`, toCSV(structTables(structSchedule(parts)).bbs), 'text/csv;charset=utf-8')],
    ] : []),
    ['RAB-export (JSON)', () => download(`${slug(mod.name)}-rab.json`, JSON.stringify(rabExport(mod, params, parts), null, 2), 'application/json')],
  ];
  const sheetSel = el('select', { 'aria-label': 'Tampak untuk SVG, Cetak, PDF', onchange: () => { sheet = sheetSel.value; } }, Object.entries(SHEETS).filter(([, v]) => !v.structural || mod.structural).map(([k, v]) => el('option', { value: k }, v.label)));
  const menu = el('div', { class: 'menu' }, btn('Ekspor ▾', (e) => { e.stopPropagation(); menu.classList.toggle('open'); }, 'pri'),
    el('div', { class: 'pop', onclick: (e) => e.stopPropagation() }, el('label', { class: 'sheetopt' }, 'Tampak SVG / Cetak / PDF / DXF 2D', sheetSel), tbBox, exp.map(([t, fn]) => btn(t, async () => { menu.classList.remove('open'); try { await fn(); } catch (err) { toast(`Ekspor gagal: ${err.message}`, true); } }))));
  document.addEventListener('click', () => menu.classList.remove('open'));

  const header = el('header', {},
    el('h1', {}, el('a', { class: 'hubl', href: '../hub/index.html', title: 'Kembali ke hub' }, 'ICS Studio'), el('span', { class: 'ver' }, '›'), mod.name, el('span', { class: 'ver' }, `v${VERSION}`)),
    undoB, redoB, presetSel, btn('Reset', () => setAll(defaults(mod.schema), true), 'ghost'),
    el('span', { class: 'sp' }),
    btn('Simpan di perangkat', saveLocal, 'ghost'), libSel, delB,
    fileIn, menu);

  const tabDefs = [['3D', 'pane3d'], ['Elevasi 2D', 'pane2d'], ['Schedule', 'paneS'], ...(mod.structural ? [['Struktur', 'paneT']] : [])];
  const tabs = el('div', { class: 'tabs', role: 'tablist' }, tabDefs.map(([t, id], i) => el('button', { role: 'tab', 'aria-selected': i === 0, 'data-pane': id, onclick: () => showTab(id) }, t)));
  const viewBtns = Object.entries({ ...VIEWS, ...(mod.structural ? SECTION_VIEWS : {}) }).map(([v, t]) => btn(t, () => { view = v; drawElev(); }, '', { 'data-view': v }));

  const exploderEl = el('input', { type: 'range', min: 0, max: 1.5, step: 0.05, value: 0, 'aria-label': 'Explode', oninput: (e) => vp.setExplode(+e.target.value) });
  const isoB = btn('Isolasi bagian', () => {
    const on = isoB.classList.contains('on');
    if (!on && !vp.selected()) return toast('Klik sebuah bagian di 3D dulu');
    isoB.classList.toggle('on', vp.isolate(!on));
  });
  // Motion bar: a module with `motion: '<param key>'` can sweep that parameter from min to max (slider or play), without touching undo history until released.
  const mo = mod.motion && allParams(mod.schema).find((q) => q.key === mod.motion);
  let anim = 0, adir = 1, atime = 0, tt = 0;
  const moSet = (t, commit) => setAll({ ...params, [mo.key]: Math.round((mo.min + (mo.max - mo.min) * t) / mo.step) * mo.step }, commit);
  const moRange = mo && el('input', { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': 'Gerak', oninput: (e) => moSet(+e.target.value / 100, false), onchange: (e) => moSet(+e.target.value / 100, true) });
  const moOut = mo && el('output', {}, '0%');
  const moPlay = mo && btn('▶ Gerak', () => {
    if (anim) { cancelAnimationFrame(anim); anim = 0; moPlay.textContent = '▶ Gerak'; setAll(params, true); return; }
    atime = performance.now(); tt = (params[mo.key] - mo.min) / (mo.max - mo.min); moPlay.textContent = '⏸ Jeda';
    const tick = (now) => {
      const t = Math.min(1, Math.max(0, tt + (adir * (now - atime)) / 3000));
      tt = t;
      atime = now;
      if (t >= 1) adir = -1; else if (t <= 0) adir = 1;
      moSet(t, false);
      anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  });
  const NAV = [['orbit', 'Orbit', 'O'], ['pan', 'Geser', 'H'], ['zoom', 'Zoom', 'Z']];
  const setTool = (t) => { vp.setTool(t); navBtns.forEach((b) => b.classList.toggle('on', b.dataset.tool === t)); };
  const navBtns = NAV.map(([t, name, key]) => btn(name, () => setTool(t), t === 'orbit' ? 'on' : '', { 'data-tool': t, title: `${name} (${key}). Tengah: orbit, Shift+tengah: geser, roda: zoom ke kursor` }));
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || !pane3d.classList.contains('show')) return;
    const n = NAV.find((x) => x[2] === e.key.toUpperCase());
    if (n) setTool(n[0]);
  });
  const tools = el('div', { class: 'vptools' },
    ...navBtns,
    btn('Fit', () => vp.fit()), btn('Reset kamera', () => { exploderEl.value = 0; vp.reset(); }),
    el('label', {}, 'Explode ', exploderEl),
    el('label', {}, el('input', { type: 'checkbox', checked: true, onchange: (e) => vp.setDims(e.target.checked) }), 'Dimensi'),
    el('label', {}, el('input', { type: 'checkbox', checked: true, onchange: (e) => vp.setGrid(e.target.checked) }), 'Grid'),
    isoB, btn('Tampilkan semua', () => { vp.clearSelection(); isoB.classList.remove('on'); }),
    ...(mo ? [el('label', {}, `${mo.label}: `, moRange, ' ', moOut), moPlay] : []),
    layerHost);

  const pane3d = el('div', { class: 'pane show', id: 'pane3d' }, tools, vpHost);
  const pane2d = el('div', { class: 'pane', id: 'pane2d' }, el('div', { class: 'vptools' }, viewBtns, btn('Unduh SVG', exp[1][1], 'ghost')), elevHost);
  const paneS = el('div', { class: 'pane', id: 'paneS' }, schedHost);
  const paneT = el('div', { class: 'pane', id: 'paneT' }, structHost);
  const app = el('div', { class: 'app' }, header, el('div', { class: 'body' }, el('aside', { class: 'panel', 'aria-label': 'Properti' }, panelHost, infoHost), el('main', { class: 'main' }, tabs, el('div', { style: 'min-height:0;display:grid' }, pane3d, pane2d, paneS, ...(mod.structural ? [paneT] : [])), status)));
  root.append(app, printHost);

  function showTab(id) {
    for (const t of tabs.children) t.setAttribute('aria-selected', t.dataset.pane === id);
    for (const p of [pane3d, pane2d, paneS, paneT]) p.classList.toggle('show', p.id === id);
    if (id === 'pane3d') vp.resize();
  }

  const vp = createViewport(vpHost, mod.viewDir3d);
  vp.onSelect((p) => { if (!p) isoB.classList.remove('on'); statusLine(p); });
  const panel = buildPanel(panelHost, mod.schema, params, (k, v, commit) => {
    params = sanitize(mod.schema, { ...params, [k]: v });
    schedule();
    if (commit) { panel.update(params); hist.push(params); store.set(key, params); syncHist(); }
  });

  function tableHTML() {
    const t = scheduleTable(sch);
    const num = (i) => (i >= 3 && i !== 7 ? ' class="n"' : '');
    return `<table class="tbl"><thead><tr>${t[0].map((h, i) => `<th${num(i)}>${h}</th>`).join('')}</tr></thead><tbody>${t.slice(1, -1).map((r) => `<tr>${r.map((c, i) => `<td${num(i)}>${typeof c === 'number' && i >= 8 ? fmtN(c, i === 8 ? 3 : 4) : String(c).replace(/</g, '&lt;')}</td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr>${t[t.length - 1].map((c, i) => `<td${num(i)}>${typeof c === 'number' && i >= 8 ? fmtN(c, i === 8 ? 3 : 4) : c}</td>`).join('')}</tr></tfoot></table>`;
  }

  function structHTML() {
    const t = structTables(structSchedule(parts));
    const tb = (rows, title) => `<h3>${title}</h3><table class="tbl"><thead><tr>${rows[0].map((h, i) => `<th${i > 2 ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c, i) => `<td${i > 2 ? ' class="n"' : ''}>${String(c).replace(/</g, '&lt;')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    return tb(t.bbs, 'Daftar pembengkokan besi (BBS)') + tb(t.rekap, 'Rekap per diameter dan batang 12 m') + tb(t.other, 'Beton, bekisting, bendrat, wiremesh');
  }

  function nestHTML() {
    const rows = nestSheets(parts);
    if (!rows.length) return '';
    return `<h3>Perkiraan kebutuhan lembar (1220 × 2440 mm, kerf 3 mm)</h3><table class="tbl"><thead><tr><th>Material</th><th class="n">Tebal</th><th class="n">Potongan</th><th class="n">Lembar</th><th class="n">Pemakaian</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${mat(r.material).label}</td><td class="n">${r.thickness} mm</td><td class="n">${r.pieces}${r.oversize ? ` (+${r.oversize} melebihi lembar)` : ''}</td><td class="n">${r.sheets}</td><td class="n">${fmtN(r.utilization * 100, 0)}%</td></tr>`).join('')}</tbody></table>`;
  }

  function statusLine(sel) {
    const b = bounds(parts);
    const [w, h, d] = b.size.map(Math.round);
    status.textContent = '';
    status.append(el('span', {}, `${parts.length} bagian`), el('span', {}, `Ukuran total ${w} × ${h} × ${d} mm`), el('span', {}, `Luas ${fmtN(sch.totals.area, 2)} m²`), el('span', {}, `Volume ${fmtN(sch.totals.volume, 3)} m³`));
    if (sel) status.append(el('strong', {}, `Terpilih: ${sel.name} (${Math.round(sel.w)}×${Math.round(sel.h)}×${Math.round(sel.d)} mm, ${sel.material})`));
  }

  function drawElev() {
    elevHost.innerHTML = viewSVG(parts, view, { width: 900, title: `${mod.name}: ${VIEWS[view] || SECTION_VIEWS[view]}`, axis: mod.sectionAxis });
    for (const b of viewBtns) b.classList.toggle('on', b.dataset.view === view);
  }

  function recompute() {
    raf = 0;
    try {
      ({ parts, schedule: sch } = evaluate(mod, params));
    } catch (e) { toast(`Parameter tidak valid: ${e.message}`, true); return; }
    vp.setParts(parts);
    if (mo) { const t = Math.round(((params[mo.key] - mo.min) / (mo.max - mo.min)) * 100); moRange.value = t; moOut.textContent = `${t}%`; }
    if (anim) return; // while playing, skip 2D/schedule redraw; the full redraw happens on pause
    const groups = [...new Set(parts.map((p) => p.group))];
    if (layerHost.dataset.g !== groups.join('|')) {
      layerHost.dataset.g = groups.join('|');
      layerHost.replaceChildren(...groups.map((g) => el('label', {}, el('input', { type: 'checkbox', checked: true, onchange: (e) => vp.setLayer(g, e.target.checked) }), g)));
    }
    drawElev();
    if (mod.info) infoHost.replaceChildren(el('h3', {}, 'Ringkasan'), ...mod.info(params).map((i) => el('div', { class: `inf ${i.ok === undefined ? '' : i.ok ? 'ok' : 'bad'}` }, el('span', {}, i.label), el('strong', {}, i.value, i.ok === undefined ? '' : i.ok ? ' ✓' : ' ⚠'))));
    schedHost.innerHTML = tableHTML() + nestHTML();
    if (mod.structural) structHost.innerHTML = structHTML();
    statusLine(vp.selected());
  }
  function schedule() { if (!raf) raf = requestAnimationFrame(recompute); }
  function syncHist() { undoB.disabled = !hist.canUndo; redoB.disabled = !hist.canRedo; }
  function jump(p) { params = p; panel.update(params); store.set(key, params); syncHist(); recompute(); }
  function setAll(p, commit) { params = p; panel.update(params); if (commit) { hist.push(params); store.set(key, params); } syncHist(); recompute(); }

  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || /input|select|textarea/i.test(e.target.tagName) && e.target.type !== 'range') return;
    if (e.key === 'z') { e.preventDefault(); jump(hist.undo()); } else if (e.key === 'y') { e.preventDefault(); jump(hist.redo()); }
  });

  syncHist();
  recompute();
  // Test/automation hook (read-mostly).
  window.ICS = window.ICS || {};
  window.ICS.studio = {
    mod, get params() { return params; }, get parts() { return parts; }, get schedule() { return sch; }, vp,
    setParam: (k, v) => { params = sanitize(mod.schema, { ...params, [k]: v }); panel.update(params); hist.push(params); recompute(); },
    glb: async () => (await partsToGLB(parts)).byteLength,
    rab: () => rabExport(mod, params, parts),
    nParams: () => Object.keys(params).length,
  };
}
