// Undo/redo history of immutable snapshots + guarded localStorage.
export class History {
  constructor(initial, limit = 100) { this.s = [initial]; this.i = 0; this.limit = limit; }
  get current() { return this.s[this.i]; }
  push(v) {
    if (JSON.stringify(v) === JSON.stringify(this.current)) return;
    this.s = this.s.slice(0, this.i + 1);
    this.s.push(v);
    if (this.s.length > this.limit) this.s.shift();
    this.i = this.s.length - 1;
  }
  get canUndo() { return this.i > 0; }
  get canRedo() { return this.i < this.s.length - 1; }
  undo() { if (this.canUndo) this.i--; return this.current; }
  redo() { if (this.canRedo) this.i++; return this.current; }
}

export const store = {
  get(k) { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};

// Named designs kept in this browser only (localStorage), one library per module.
export const library = {
  key: (id) => `ics.${id}.library`,
  list(id) { const o = store.get(library.key(id)); return o && typeof o === 'object' ? Object.keys(o).sort() : []; },
  get(id, name) { const o = store.get(library.key(id)); return o && o[name] ? o[name].params : null; },
  save(id, name, params) {
    const n = String(name).trim().slice(0, 60);
    if (!n) return false;
    const o = store.get(library.key(id)) || {};
    o[n] = { params, savedAt: new Date().toISOString() };
    return store.set(library.key(id), o); // false when storage is full or blocked
  },
  remove(id, name) { const o = store.get(library.key(id)) || {}; delete o[name]; return store.set(library.key(id), o); },
};
