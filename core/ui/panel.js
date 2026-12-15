// Auto-generated property panel from a schema. onChange(key, value, commit).
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}

export function buildPanel(host, schema, values, onChange) {
  const inputs = {};
  host.innerHTML = '';
  for (const g of schema.groups) {
    const d = el('details', { class: 'grp', open: g.open !== false }, el('summary', {}, g.label));
    for (const p of g.params) {
      const id = `p-${p.key}`;
      let row;
      if (p.type === 'number') {
        const num = el('input', { type: 'number', id, min: p.min, max: p.max, step: p.step, 'aria-label': p.label });
        const rng = el('input', { type: 'range', min: p.min, max: p.max, step: p.step, 'aria-label': `${p.label} (geser)` });
        const sync = (v) => { num.value = v; rng.value = v; };
        rng.addEventListener('input', () => { sync(rng.value); onChange(p.key, Number(rng.value), false); });
        rng.addEventListener('change', () => onChange(p.key, Number(rng.value), true));
        num.addEventListener('change', () => { if (num.value !== '') onChange(p.key, Number(num.value), true); });
        row = el('div', { class: 'row' }, el('label', { for: id }, p.label, el('em', {}, p.unit ? ` (${p.unit})` : '')), el('div', { class: 'ctl' }, rng, num));
        inputs[p.key] = { set: sync };
      } else if (p.type === 'select') {
        const s = el('select', { id }, p.options.map((o) => el('option', { value: o.v }, o.label)));
        s.addEventListener('change', () => onChange(p.key, p.options.find((o) => String(o.v) === s.value).v, true));
        row = el('div', { class: 'row' }, el('label', { for: id }, p.label), el('div', { class: 'ctl' }, s));
        inputs[p.key] = { set: (v) => { s.value = v; } };
      } else {
        const c = el('input', { type: 'checkbox', id });
        c.addEventListener('change', () => onChange(p.key, c.checked, true));
        row = el('div', { class: 'row chk' }, c, el('label', { for: id }, p.label));
        inputs[p.key] = { set: (v) => { c.checked = !!v; c.value = ''; } };
      }
      d.append(row);
    }
    host.append(d);
  }
  const update = (v) => { for (const [k, i] of Object.entries(inputs)) i.set(v[k]); };
  update(values);
  return { update };
}
