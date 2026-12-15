// All modules, in phase order. Tests, build and the hub read this list.
import simpan from './ics-simpan/index.js';

export const MODULES = [simpan];
export const byId = (id) => MODULES.find((m) => m.id === id);
