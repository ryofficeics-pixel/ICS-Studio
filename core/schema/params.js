// Parameter schema helpers. A schema is { groups: [{ id, label, open?, params: [...] }] }.
// param: { key, label, type: 'number'|'select'|'bool', def, min, max, step, unit, options:[{v,label}] }
export const allParams = (schema) => schema.groups.flatMap((g) => g.params);

export function defaults(schema) {
  const o = {};
  for (const p of allParams(schema)) o[p.key] = p.def;
  return o;
}

// Coerce arbitrary input to a valid parameter set (clamp, snap to step, drop unknown keys).
export function sanitize(schema, input = {}) {
  const out = {};
  for (const p of allParams(schema)) {
    let v = input?.[p.key];
    if (v === undefined) v = p.def;
    if (p.type === 'bool') out[p.key] = Boolean(v);
    else if (p.type === 'select') out[p.key] = p.options.some((o) => String(o.v) === String(v)) ? p.options.find((o) => String(o.v) === String(v)).v : p.def;
    else {
      let n = Number(v);
      if (!Number.isFinite(n)) n = p.def;
      n = Math.min(p.max, Math.max(p.min, n));
      const k = Math.round((n - p.min) / p.step);
      n = Math.min(p.max, +(p.min + k * p.step).toFixed(6));
      out[p.key] = n;
    }
  }
  return out;
}

export function validateSchema(schema) {
  const errs = [];
  const seen = new Set();
  for (const p of allParams(schema)) {
    if (!p.key || seen.has(p.key)) errs.push(`duplicate/empty key ${p.key}`);
    seen.add(p.key);
    if (!p.label) errs.push(`${p.key}: no label`);
    if (p.type === 'number') {
      if (!(p.min < p.max) || !(p.step > 0)) errs.push(`${p.key}: bad range`);
      else if (!(p.def >= p.min && p.def <= p.max)) errs.push(`${p.key}: default out of range`);
    } else if (p.type === 'select') {
      if (!p.options?.length || !p.options.some((o) => o.v === p.def)) errs.push(`${p.key}: bad select default`);
    } else if (p.type !== 'bool') errs.push(`${p.key}: unknown type ${p.type}`);
  }
  return errs;
}

// Shorthand constructors keep module schemas compact.
export const num = (key, label, def, min, max, step = 1, unit = /^(Jumlah|Laci|Rak)\b/.test(label) ? '' : 'mm') => ({ key, label, type: 'number', def, min, max, step, unit });
export const sel = (key, label, def, options) => ({ key, label, type: 'select', def, options: options.map((o) => (Array.isArray(o) ? { v: o[0], label: o[1] } : o)) });
// Shared open/close slider (percent) for modules with doors, drawers, gates or lids; see `motion` in the module contract.
export const openP = (label = 'Buka pintu dan laci') => num('open', label, 0, 0, 100, 1, '%');
export const bool = (key, label, def) => ({ key, label, type: 'bool', def });
export const group = (id, label, params, open = true) => ({ id, label, open, params });
