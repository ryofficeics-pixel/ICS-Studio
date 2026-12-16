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

import plafon from './ics-plafon/index.js';
import lantai from './ics-lantai/index.js';
import pagar from './ics-pagar/index.js';
import kanopi from './ics-kanopi/index.js';
import partisi from './ics-partisi/index.js';
import tv from './ics-tv/index.js';

import pondasi from './ics-pondasi/index.js';
import portal from './ics-portal/index.js';
import kuda from './ics-kuda/index.js';
import parkir from './ics-parkir/index.js';
import talang from './ics-talang/index.js';

import odu from './ics-odu/index.js';
import tangga from './ics-tangga/index.js';
import rak from './ics-rak/index.js';
import rolling from './ics-rolling/index.js';
import septic from './ics-septic/index.js';

import garasi from './ics-garasi/index.js';
import kolam from './ics-kolam/index.js';
import tandon from './ics-tandon/index.js';
import mezanin from './ics-mezanin/index.js';

import sloof from './ics-sloof/index.js';
import balok from './ics-balok/index.js';
import kolom from './ics-kolom/index.js';
import ringbalok from './ics-ringbalok/index.js';
import dak from './ics-dak/index.js';
import kantilever from './ics-kantilever/index.js';

export const MODULES = [simpan, bukaan, wall, tidur, duduk, meja, vanity, dapur, island, tub, atap, naik, gorden, pendant, kamar, ruang, plafon, lantai, pagar, kanopi, partisi, tv, pondasi, portal, kuda, parkir, talang, odu, tangga, rak, rolling, septic, garasi, kolam, tandon, mezanin, ui, sloof, balok, kolom, ringbalok, dak, kantilever];
export const byId = (id) => MODULES.find((m) => m.id === id);
