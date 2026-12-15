import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { project, VIEWS, SHEETS } from '../elevation/elevation.js';
import { mat } from '../schema/materials.js';
import { scheduleTable } from '../schedule/schedule.js';
import { VERSION } from '../version.js';
import { pickScale } from './sheet.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// A3 landscape, ISO 5457 margins: 20 mm binding (left), 10 mm others. Text >= 1.8 mm printed.
const PW = 420, PH = 297, FX = 20, FY = 10, FW = 390, FH = 277, TBW = 180, TBH = 42, TBX = FX + FW - TBW, TBY = FY + FH - TBH;
const MM = 2.8346; // pt per mm
const pt = (mm) => mm * MM;

export const TB_FIELDS = [['company', 'Perusahaan'], ['project', 'Proyek'], ['location', 'Lokasi'], ['client', 'Klien'], ['drawn', 'Digambar'], ['checked', 'Diperiksa'], ['approved', 'Disetujui'], ['rev', 'Revisi'], ['status', 'Status']];
export const TB_DEFAULT = { company: '', project: '', location: '', client: '', drawn: '', checked: '', approved: '', rev: '00', status: 'DRAFT' };

function cell(doc, x, y, w, h, label, value, size = 2.5) {
  doc.setLineWidth(0.18); doc.rect(x, y, w, h);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(pt(1.9)); doc.setTextColor(90);
  doc.text(label, x + 1, y + 2.3);
  doc.setFontSize(pt(size)); doc.setTextColor(0);
  doc.text(String(value || ''), x + 1, y + h - 1.6, { maxWidth: w - 2 });
}

function frame(doc, tb, mod, { no, total, scale, title }) {
  doc.setDrawColor(0); doc.setLineWidth(0.5); doc.rect(FX, FY, FW, FH);
  const x = TBX, y = TBY, w = TBW, h = TBH;
  doc.setLineWidth(0.35); doc.rect(x, y, w, h);
  doc.setFont('helvetica', 'bold'); doc.setFontSize(pt(3.5)); doc.setTextColor(0);
  doc.text(tb.company || 'ICS Studio', x + 2, y + 5.5, { maxWidth: w - 4 });
  const r = 8, hh = (h - r) / 3; // 3 rows under the company line
  cell(doc, x, y + r, 100, hh, 'PROYEK', tb.project); cell(doc, x + 100, y + r, 80, hh, 'LOKASI / KLIEN', [tb.location, tb.client].filter(Boolean).join(' / '));
  cell(doc, x, y + r + hh, 100, hh, 'JUDUL GAMBAR', title, 2.8); cell(doc, x + 100, y + r + hh, 40, hh, 'NO. LEMBAR', no); cell(doc, x + 140, y + r + hh, 40, hh, 'LEMBAR', `${no.split('-').pop() * 1 || 1} / ${total}`);
  const y3 = y + r + 2 * hh, cw = w / 8;
  [['SKALA', scale], ['UKURAN', 'A3'], ['TANGGAL', new Date().toISOString().slice(0, 10)], ['REV', tb.rev], ['STATUS', tb.status], ['DIGAMBAR', tb.drawn], ['DIPERIKSA', tb.checked], ['DISETUJUI', tb.approved]]
    .forEach(([l, v], i) => cell(doc, x + i * cw, y3, cw, hh, l, v, 2.2));
  doc.setFont('helvetica', 'normal'); doc.setFontSize(pt(2)); doc.setTextColor(90);
  doc.text(`ICS Studio v${VERSION}. Gambar dari konfigurator parametrik: bukan gambar kerja yang disetujui; ukuran mengikuti parameter (mm).`, FX + 2, FY + FH - 2, { maxWidth: TBX - FX - 6 });
  doc.setTextColor(0);
}

function dimLine(doc, x1, y1, x2, y2, text, vertical) {
  doc.setLineWidth(0.18); doc.setDrawColor(15, 118, 110); doc.setTextColor(15, 118, 110);
  doc.line(x1, y1, x2, y2);
  const t = 1.2;
  if (vertical) { doc.line(x1 - t, y1, x1 + t, y1); doc.line(x2 - t, y2, x2 + t, y2); } else { doc.line(x1, y1 - t, x1, y1 + t); doc.line(x2, y2 - t, x2, y2 + t); }
  doc.setFontSize(pt(2.5));
  if (vertical) doc.text(text, x1 - 1, (y1 + y2) / 2, { angle: 90, align: 'center' }); else doc.text(text, (x1 + x2) / 2, y1 - 1, { align: 'center' });
  doc.setDrawColor(0); doc.setTextColor(0);
}

// A3 sheet 1: views at ONE standard scale (drawn 1:den on paper) with overall dimensions; then the schedule pages.
export function buildPDF(mod, parts, sch, views = SHEETS.ortho.views, tb = {}) {
  tb = { ...TB_DEFAULT, ...tb };
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3' });
  const pr = views.map((v) => ({ v, ...project(parts, v) }));
  const areaW = FW - 24, areaH = TBY - FY - 26, GAP = 16;
  const den = pickScale(pr.map((q) => ({ w: q.box.x1 - q.box.x0, h: q.box.y1 - q.box.y0 })), areaW, areaH, GAP), k = 1 / den;
  const totalW = pr.reduce((s, q) => s + (q.box.x1 - q.box.x0) * k, 0) + GAP * (pr.length - 1);
  let ox = FX + 14 + (areaW - totalW) / 2;
  const oy = FY + 18;
  doc.setLineWidth(0.15); doc.setDrawColor(43, 49, 56);
  for (const { v, items, box } of pr) {
    const w = (box.x1 - box.x0) * k, h = (box.y1 - box.y0) * k;
    for (const it of items) {
      const pts = it.poly.map(([u, vv]) => [ox + (u - box.x0) * k, oy + (vv - box.y0) * k]);
      doc.setFillColor(...rgb(mat(it.material).color));
      doc.lines(pts.slice(1).map((p, j) => [p[0] - pts[j][0], p[1] - pts[j][1]]), pts[0][0], pts[0][1], [1, 1], 'FD', true);
    }
    doc.setFont('helvetica', 'bold'); doc.setFontSize(pt(2.8));
    doc.text(`${VIEWS[v].toUpperCase()}   1:${den}`, ox, oy + h + (v === 'iso' || v === 'axon' ? 6 : 14));
    if (v === 'front' || v === 'side' || v === 'top') {
      doc.setFont('helvetica', 'normal');
      dimLine(doc, ox, oy + h + 6, ox + w, oy + h + 6, `${Math.round(box.x1 - box.x0)}`, false);
      dimLine(doc, ox - 6, oy, ox - 6, oy + h, `${Math.round(box.y1 - box.y0)}`, true);
    }
    ox += w + GAP;
  }
  const t = scheduleTable(sch);
  doc.addPage();
  autoTable(doc, { head: [t[0]], body: t.slice(1), styles: { fontSize: pt(2.6) }, headStyles: { fillColor: [15, 118, 110] }, margin: { left: FX + 2, right: PW - FX - FW + 2, top: FY + 4, bottom: PH - TBY + 4 } });
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    frame(doc, tb, mod, { no: `${mod.code}-${String(i).padStart(2, '0')}`, total, scale: i === 1 ? `1:${den}` : 'NTS', title: i === 1 ? `${mod.name} (${views.map((v) => VIEWS[v]).join(', ')})` : `${mod.name}: schedule` });
  }
  return doc;
}

export function exportPDF(mod, parts, sch, name, views, tb) {
  buildPDF(mod, parts, sch, views, tb).save(name);
}
