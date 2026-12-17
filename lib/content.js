// Опублікований контент, чернетка, історія.
import { data } from './store.js';
import { clean } from '../public/shared/schema.js';
import { DEFAULTS } from '../public/shared/defaults.js';

export const HISTORY_MAX = 50;
const K = { pub: 'site/published.json', draft: 'site/draft.json', hist: 'site/history.json', ver: id => `site/history/${id}.json`, admins: 'site/admins.json' };

// Опублікований документ. Якщо сховище недоступне — defaults, сайт ніколи не порожній.
export async function getPublished() {
  try {
    const p = await data.get(K.pub);
    return { doc: clean(p?.doc || DEFAULTS), at: p?.at || 0, by: p?.by || '' };
  } catch (e) {
    console.error('published read failed', e);
    return { doc: clean(DEFAULTS), at: 0, by: '', fallback: true };
  }
}
export async function getDraft() {
  const d = await data.get(K.draft);
  return d ? { doc: clean(d.doc), at: d.at, by: d.by, base: d.base || 0 } : null;
}
export async function saveDraft(doc, by, base) {
  const d = { doc: clean(doc), at: Date.now(), by, base };
  await data.put(K.draft, d);
  return d;
}
export const dropDraft = () => data.del(K.draft);

export async function history() { return (await data.get(K.hist)) || []; }
export async function getVersion(id) { if (!/^\d+$/.test(String(id))) return null; return data.get(K.ver(id)); }

const LABELS = { hero: 'Головний екран', equipment: 'Техніка', how: 'Етапи', about: 'Про нас', form: 'Форма заявки', header: 'Меню', footer: 'Низ сайту', site: 'Контакти', legal: 'Політика й оферта', cityTpl: 'Шаблон міст' };
export function diffNote(prev, next) {
  if (!prev) return 'Перша публікація';
  const parts = Object.keys(LABELS).filter(k => JSON.stringify(prev[k]) !== JSON.stringify(next[k])).map(k => LABELS[k]);
  const pc = prev.cities || [], nc = next.cities || [];
  if (JSON.stringify(pc) !== JSON.stringify(nc)) {
    const added = nc.filter(c => !pc.some(x => x.id === c.id)).length, removed = pc.filter(c => !nc.some(x => x.id === c.id)).length;
    parts.push(added || removed ? `Міста (${[added && '+' + added, removed && '−' + removed].filter(Boolean).join(', ')})` : 'Міста');
  }
  if (JSON.stringify(prev.oblasts || []) !== JSON.stringify(next.oblasts || [])) parts.push('Області');
  return parts.length ? 'Змінено: ' + parts.join(', ') : 'Без змін';
}

export async function publish(doc, by, note) {
  doc = clean(doc);
  const prev = await getPublished();
  const at = Date.now();
  const entry = { id: String(at), at, by, note: note || diffNote(prev.at ? prev.doc : null, doc) };
  await data.put(K.ver(entry.id), { doc, at, by });
  await data.put(K.pub, { doc, at, by });
  const h = [entry, ...(await history())];
  for (const old of h.splice(HISTORY_MAX)) await data.del(K.ver(old.id)).catch(() => {});
  await data.put(K.hist, h);
  await dropDraft();
  return entry;
}

export async function admins() { return (await data.get(K.admins)) || []; }
export async function setAdmins(list) { await data.put(K.admins, list); }
