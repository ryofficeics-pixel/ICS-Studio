import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { project, VIEWS, SHEETS } from '../elevation/elevation.js';
import { mat } from '../schema/materials.js';
import { scheduleTable } from '../schedule/schedule.js';
import { VERSION } from '../version.js';

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Vector drawing of the three views (page 1) + schedule table. Returns the jsPDF doc.
export function buildPDF(mod, parts, sch, views = SHEETS.ortho.views) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFontSize(14);
  doc.text(`${mod.name}  v${VERSION}`, 10, 12);
  const cellW = (277 - 4 * (views.length - 1)) / views.length, cellH = 150;
  views.forEach((v, i) => {
    const { items, box } = project(parts, v);
    const w = box.x1 - box.x0, h = box.y1 - box.y0, k = Math.min((cellW - 6) / w, (cellH - 20) / h);
    const ox = 10 + i * (cellW + 4) + (cellW - w * k) / 2, oy = 28;
    doc.setFontSize(9);
    doc.text(VIEWS[v], 10 + i * (cellW + 4), 22);
    doc.setLineWidth(0.15);
    doc.setDrawColor(43, 49, 56);
    for (const it of items) {
      const pts = it.poly.map(([u, vv]) => [ox + (u - box.x0) * k, oy + (vv - box.y0) * k]);
      doc.setFillColor(...rgb(mat(it.material).color));
      doc.lines(pts.slice(1).map((p, j) => [p[0] - pts[j][0], p[1] - pts[j][1]]), pts[0][0], pts[0][1], [1, 1], 'FD', true);
    }
    doc.setFontSize(8);
    doc.text(`${Math.round(w)} x ${Math.round(h)} mm`, 10 + i * (cellW + 4), 28 + h * k + 8);
  });
  doc.addPage();
  const t = scheduleTable(sch);
  autoTable(doc, { head: [t[0]], body: t.slice(1), styles: { fontSize: 8 }, headStyles: { fillColor: [15, 118, 110] }, margin: { left: 10, right: 10 } });
  return doc;
}

export function exportPDF(mod, parts, sch, name, views) {
  buildPDF(mod, parts, sch, views).save(name);
}
