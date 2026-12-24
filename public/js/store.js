// Saving. The page has its own small database with three collections:
//   edits      objects you moved, changed, added or deleted
//   looks      the colours in use (whole hotel, rooms, kinds of object)
//   templates  colour mixes you saved under a name
// Everything survives closing the page, and Claude can read it and build it into the plans.
import { tell } from './state.js';

const COLLECTIONS = ['edits', 'looks', 'templates'], waiting = new Map(), known = new Map(), saved = new Map(); // "edits/f2--..." -> value
let db = null, busy = false, timer;
export const edits = new Map(); // key -> { floor, id, object } ; object is null when it was deleted
export let status = 'Connecting…';
const say = s => { status = s; tell('status', s); }; let off = 'Not saved: use Copy changes';

export async function connect(apply) {
  const slow = setTimeout(() => say('Not saved yet'), 10000), done = new Set();
  try {
    db = await window.claude?.use?.('db'); if (!db) throw 0;
    for (const name of COLLECTIONS) db.collection(name).onSnapshot(snap => {
      const now = new Map(snap.docs.map(d => [name + '/' + d.id, d.data()])), list = [], id = k => k.slice(name.length + 1);
      for (const [k, v] of now) if (!waiting.has(k) && JSON.stringify(known.get(k)) !== JSON.stringify(v)) { const value = structuredClone(v); if (name === 'edits') edits.set(id(k), value); saved.set(k, value); known.set(k, v); list.push({ id: id(k), value }); }
      if (!snap.metadata?.fromCache) for (const [k, was] of [...known]) if (k.startsWith(name + '/') && !now.has(k) && !waiting.has(k)) { if (name === 'edits') edits.delete(id(k)); saved.delete(k); known.delete(k); list.push({ id: id(k), was }); }
      if (list.length) apply(name, list); done.add(name); if (done.size === COLLECTIONS.length) { clearTimeout(slow); if (!waiting.size) say('Saved'); }
    }, () => { clearTimeout(slow); say('Could not load what was saved'); });
  } catch { // outside Claude (the public site): show the design as last sent from Claude; changes stay in this visit only
    clearTimeout(slow); db = null; let shown = null;
    try { const r = await fetch('data/saved.json'); if (r.ok) shown = await r.json(); } catch { }
    if (!shown) return say(off); off = 'Try anything: your changes are not saved';
    for (const name of COLLECTIONS) { const list = Object.entries(shown[name] || {}).map(([id, value]) => ({ id, value })); for (const { id, value } of list) { if (name === 'edits') edits.set(id, value); saved.set(name + '/' + id, value); } if (list.length) apply(name, list); }
    say(off);
  }
}

// value undefined = delete the record
export function put(path, value) {
  if (value === undefined) saved.delete(path); else saved.set(path, value);
  waiting.set(path, value === undefined ? undefined : structuredClone(value)); say(db ? 'Saving…' : off); clearTimeout(timer); timer = setTimeout(flush, 500);
}
// object = the new version, null = deleted, undefined = back to the original
export function record(floor, id, object) {
  const k = `f${floor}--${id}`, v = object === undefined ? undefined : { floor, id, object };
  if (v) edits.set(k, v); else edits.delete(k); put('edits/' + k, v);
}
async function flush() {
  if (!db || busy) return; busy = true;
  try {
    while (waiting.size) {
      const [k, v] = waiting.entries().next().value, doc = db.doc(k);
      if (v === undefined) await doc.delete(); else await doc.set(v);
      if (v === undefined) known.delete(k); else known.set(k, v);
      if (waiting.get(k) === v) waiting.delete(k);
    }
    say('Saved');
  } catch { say('Could not save. Trying again…'); setTimeout(flush, 4000); }
  busy = false;
}
export const asText = () => JSON.stringify(Object.fromEntries(saved), null, 1);
