// Preferred print scales (ICS-ENG-CAD-STD-001 §4.1): pick the largest standard scale that fits the views.
export const SCALES = [1, 2, 5, 10, 20, 25, 50, 75, 100, 125, 150, 200, 250, 500, 1000];

// boxes: [{w,h}] in real mm; areaW/areaH/gap in paper mm. Returns the denominator (1:den).
export function pickScale(boxes, areaW, areaH, gap = 14) {
  for (const den of SCALES) {
    const tw = boxes.reduce((s, b) => s + b.w / den, 0) + gap * (boxes.length - 1);
    if (tw <= areaW && Math.max(...boxes.map((b) => b.h)) / den <= areaH) return den;
  }
  return SCALES[SCALES.length - 1];
}
