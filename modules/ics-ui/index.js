// Reference page for the ICS UI kit (kind: 'page'): every shared control rendered live.
import { el, buildPanel } from '../../core/ui/panel.js';
import { toast } from '../../core/ui/app.js';
import { num, sel, bool, group, defaults } from '../../core/schema/params.js';
import { VERSION } from '../../core/version.js';

const demoSchema = { groups: [
  group('a', 'Grup terbuka', [num('w', 'Lebar', 900, 300, 3000, 10), sel('s', 'Pilihan', 'b', [['a', 'Opsi A'], ['b', 'Opsi B']]), bool('c', 'Kotak centang', true)]),
  group('b', 'Grup tertutup', [num('n', 'Jumlah', 3, 1, 10, 1, '')], false),
] };
const TOKENS = [['--acc', 'Aksen'], ['--acc-soft', 'Aksen lembut'], ['--ink', 'Teks'], ['--mut', 'Teks redup'], ['--line', 'Garis'], ['--bg', 'Latar'], ['--warn', 'Peringatan'], ['--err', 'Galat']];

export default {
  id: 'ics-ui', name: 'ICS-UI', code: 'UIK', phase: 'F5', kind: 'page', description: 'Referensi komponen UI kit ICS Studio.',
  icon: '<rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="4"/><path d="M3 15h8M3 19h5M15 15h6v6h-6z"/>',
  render(root) {
    const sec = (title, ...kids) => el('section', { class: 'sect' }, el('h2', {}, title), ...kids);
    const out = el('code', {}, '');
    const vals = defaults(demoSchema);
    const panelHost = el('div', { style: 'max-width:340px;border:1px solid var(--line);padding:8px 12px;border-radius:8px;background:var(--surf)' });
    const show = () => { out.textContent = JSON.stringify(vals); };
    buildPanel(panelHost, demoSchema, vals, (k, v) => { vals[k] = v; show(); });
    show();
    const tabs = ['3D', 'Elevasi 2D', 'Schedule'].map((t, i) => el('button', { role: 'tab', 'aria-selected': i === 0, onclick: (e) => { for (const x of e.target.parentNode.children) x.setAttribute('aria-selected', x === e.target); } }, t));
    root.append(el('main', { class: 'page' },
      el('h1', {}, 'ICS-UI ', el('small', { style: 'font-weight:400;color:var(--mut);font-size:14px' }, `v${VERSION}`)),
      el('p', { class: 'lead' }, 'Komponen bersama yang dipakai semua modul ICS Studio. Semua kontrol di bawah adalah elemen asli yang bisa dicoba.'),
      sec('Warna', el('div', { class: 'demo' }, TOKENS.map(([v, n]) => el('div', { class: 'sw', style: `background:var(${v});color:${v === '--bg' || v === '--line' || v === '--acc-soft' ? 'var(--ink)' : '#fff'}` }, n, el('br'), v)))),
      sec('Tombol', el('div', { class: 'demo' }, el('button', { type: 'button' }, 'Standar'), el('button', { type: 'button', class: 'pri' }, 'Utama'), el('button', { type: 'button', class: 'ghost' }, 'Transparan'), el('button', { type: 'button', class: 'on' }, 'Aktif'), el('button', { type: 'button', disabled: true }, 'Nonaktif'), el('button', { type: 'button', onclick: () => toast('Contoh notifikasi') }, 'Tampilkan toast'), el('button', { type: 'button', onclick: () => toast('Contoh galat', true) }, 'Toast galat'))),
      sec('Panel properti (dibuat dari skema)', el('div', { class: 'demo', style: 'align-items:flex-start' }, panelHost, el('div', {}, el('p', {}, 'Nilai saat ini:'), out))),
      sec('Tab', el('div', { class: 'tabs', role: 'tablist', style: 'border:1px solid var(--line);border-radius:8px' }, tabs)),
      sec('Tabel', el('table', { class: 'tbl' }, el('thead', {}, el('tr', {}, el('th', {}, 'Nama'), el('th', { class: 'n' }, 'Qty'), el('th', { class: 'n' }, 'Luas (m²)'))), el('tbody', {}, el('tr', {}, el('td', {}, 'Sisi'), el('td', { class: 'n' }, '2'), el('td', { class: 'n' }, '2,26'))), el('tfoot', {}, el('tr', {}, el('td', {}, 'TOTAL'), el('td', { class: 'n' }, '2'), el('td', { class: 'n' }, '2,26'))))),
      sec('Ringkasan dan status', el('div', { class: 'info', style: 'max-width:340px' }, el('h3', {}, 'Ringkasan'), el('div', { class: 'inf ok' }, el('span', {}, 'Nilai baik'), el('strong', {}, '175 mm ✓')), el('div', { class: 'inf bad' }, el('span', {}, 'Perlu dicek'), el('strong', {}, '720 mm ⚠'))), el('div', { class: 'status', style: 'margin-top:10px' }, el('span', {}, '12 bagian'), el('span', {}, 'Ukuran total 900 × 2100 × 550 mm')))));
  },
};
