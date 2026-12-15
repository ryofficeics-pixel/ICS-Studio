import { bounds } from '../../core/geometry/parts.js';
// shortcut: envelope read from the generated parts (for tilted members); use an analytic envelope where parts are axis-aligned.
export const envOf = (gen) => (p) => { const b = bounds(gen(p)); return { x: [b.min[0], b.max[0]], y: [b.min[1], b.max[1]], z: [b.min[2], b.max[2]] }; };
