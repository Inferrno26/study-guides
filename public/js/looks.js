// Which colour every part has. Colours are looked up in this order:
//   one object  ->  its kind (all wardrobes)  ->  its room  ->  the whole hotel
// Everything here is saved in the page's database: "looks" (what is in use) and "templates" (mixes you named).
import { tell } from './state.js';
import { STYLES, PARTS, DECORS } from './styles.js';
import { put as save } from './store.js';

export const looks = new Map(), templates = new Map(); // key -> { from, colours } and id -> { name, colours }
export const isHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
const clean = c => Object.fromEntries(Object.entries(c || {}).filter(([k, v]) => k in PARTS && isHex(v)));
const FIRST = 'ionian/0';

// The colours of a starting style ("ionian/1") or of a saved template ("t:abc")
export function coloursOf(ref = FIRST) {
  const [id, p] = ref.split('/'), s = STYLES.find(q => q.id === id);
  if (ref.startsWith('t:') && templates.has(ref.slice(2))) return { ...coloursOf(FIRST), ...clean(templates.get(ref.slice(2)).colours) };
  if (!s) return coloursOf(FIRST);
  const q = s.pals[+p || 0] || s.pals[0];
  return { wall: s.wall, outside: s.wall, floor: s.floor, curtain: s.curtain, wood: s.wood, door: s.wood, bed: s.bed, throw: q.thr, sofa: q.sofa, accent: q.acc, rug: s.rug, tile: s.tile, stone: s.stone, metal: s.metal, trim: '#fbf8f3', ceiling: '#fdfbf7', shade: '#fff3dc', pot: s.pot || '#b5552f' };
}
export const nameOf = ref => ref?.startsWith('t:') ? templates.get(ref.slice(2))?.name || 'Deleted template' : STYLES.find(s => s.id === ref?.split('/')[0])?.name || STYLES[0].name;
export const hotel = () => looks.get('hotel') || { from: FIRST, colours: {} };
export const hotelColours = () => ({ ...coloursOf(hotel().from), ...clean(hotel().colours) });

// Decor follows the template, unless you chose another one.
export const decorOf = look => { const f = look?.from, d = look?.decor || (f?.startsWith('t:') ? templates.get(f.slice(2))?.decor : STYLES.find(s => s.id === f?.split('/')[0])?.decor); return d in DECORS ? d : 'simple'; };
export const roomDecor = (floor, id, whole = decorOf(hotel())) => { const l = id && looks.get(roomKey(floor, id)); return l?.from || l?.decor ? decorOf(l) : whole; };

export const roomKey = (floor, id) => 'room--' + (id === 'Hall' ? `hall-${floor}` : id.replace('.', ''));
export const typeKey = type => 'type--' + type;
const pick = (look, part) => { const v = look?.colours?.[part]; return isHex(v) ? v : null; };
export const roomColour = (floor, id, part) => pick(looks.get(roomKey(floor, id)), part);
export const colourFor = (o, part, floor, room) => pick(o, part) || pick(looks.get(typeKey(o.type)), part) || (room && roomColour(floor, room, part)) || null;

// value undefined = back to normal
export function setLook(key, value, quiet) { if (value) looks.set(key, value); else looks.delete(key); if (!quiet) save('looks/' + key, value); tell('look', key); }
export function setTemplate(id, value) { if (value) templates.set(id, value); else templates.delete(id); save('templates/' + id, value); tell('look', 'hotel'); }
