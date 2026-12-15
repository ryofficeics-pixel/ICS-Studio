// All modules, in phase order. Tests, build and the hub read this list.
import simpan from './ics-simpan/index.js';
import bukaan from './ics-bukaan/index.js';
import wall from './ics-wall/index.js';
import tidur from './ics-tidur/index.js';
import duduk from './ics-duduk/index.js';
import meja from './ics-meja/index.js';
import vanity from './ics-vanity/index.js';
import dapur from './ics-dapur/index.js';
import island from './ics-island/index.js';
import tub from './ics-tub/index.js';
import atap from './ics-atap/index.js';
import naik from './ics-naik/index.js';
import gorden from './ics-gorden/index.js';
import pendant from './ics-pendant/index.js';
import kamar from './ics-kamar/index.js';
import ruang from './ics-ruang/index.js';
import ui from './ics-ui/index.js';

export const MODULES = [simpan, bukaan, wall, tidur, duduk, meja, vanity, dapur, island, tub, atap, naik, gorden, pendant, kamar, ruang, ui];
export const byId = (id) => MODULES.find((m) => m.id === id);
