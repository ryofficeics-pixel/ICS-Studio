// All modules, in phase order. Tests, build and the hub read this list.
import simpan from './ics-simpan/index.js';
import bukaan from './ics-bukaan/index.js';
import wall from './ics-wall/index.js';

export const MODULES = [simpan, bukaan, wall];
export const byId = (id) => MODULES.find((m) => m.id === id);
