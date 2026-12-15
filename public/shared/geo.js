// Області, адреси сторінок (транслітерація за постановою КМУ №55), відмінки, відстані.

export const HUB = 'orenda-spetstekhniky';
export const BASE = { lat: 49.8397, lng: 24.0297, name: 'Львів', loc: 'у Львові' };

const OBL = [
  ['vinnytska', 'Вінницька'], ['volynska', 'Волинська'], ['dnipropetrovska', 'Дніпропетровська'],
  ['donetska', 'Донецька'], ['zhytomyrska', 'Житомирська'], ['zakarpatska', 'Закарпатська'],
  ['zaporizka', 'Запорізька'], ['ivano-frankivska', 'Івано-Франківська'], ['kyivska', 'Київська'],
  ['kirovohradska', 'Кіровоградська'], ['luhanska', 'Луганська'], ['lvivska', 'Львівська'],
  ['mykolaivska', 'Миколаївська'], ['odeska', 'Одеська'], ['poltavska', 'Полтавська'],
  ['rivnenska', 'Рівненська'], ['sumska', 'Сумська'], ['ternopilska', 'Тернопільська'],
  ['kharkivska', 'Харківська'], ['khersonska', 'Херсонська'], ['khmelnytska', 'Хмельницька'],
  ['cherkaska', 'Черкаська'], ['chernivetska', 'Чернівецька'], ['chernihivska', 'Чернігівська']
];
const prep = w => /^[аеєиіїоюяАЕЄИІЇОЮЯ]/.test(w) ? 'в' : 'у';
export const OBLASTS = OBL.map(([s, n]) => {
  const loc = n.replace(/ка$/, 'кій');
  return { slug: s + '-oblast', name: n + ' область', loc: `${prep(n)} ${loc} області` };
});
OBLASTS.push({ slug: 'kyiv', name: 'Київ', loc: 'у Києві' });
export const oblastBySlug = s => OBLASTS.find(o => o.slug === s);

const TR = { а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh', з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch',
  ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia', '’': '', "'": '', 'ʼ': '' };
const TR0 = { є: 'ye', ї: 'yi', й: 'y', ю: 'yu', я: 'ya' };
export function slugify(s) {
  s = String(s || '').toLowerCase().replace(/зг/g, 'zgh');
  let out = '', start = true;
  for (const ch of s) {
    if (/[a-z0-9]/.test(ch)) { out += ch; start = false; continue; }
    if (ch in TR) { out += (start && TR0[ch]) || TR[ch]; start = false; continue; }
    out += '-'; start = true;
  }
  return out.replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
}

// Підказка для місцевого відмінка («у Стрию»). Мова нерегулярна, тому адмін перевіряє вручну.
export function guessLoc(name) {
  const n = String(name || '').trim();
  if (!n) return '';
  let w = n;
  if (/ів$/.test(n)) w = n.replace(/([чшжщ])ів$/, '$1еві').replace(/ів$/, 'ові');
  else if (/[ий]й$/.test(n)) w = n.replace(/[ий]й$/, m => m[0] === 'и' ? 'ию' : 'ії');
  else if (/[ая]$/.test(n)) w = n.replace(/а$/, 'і').replace(/я$/, 'і');
  else if (/е$|о$|і$/.test(n)) w = n;
  else if (/ь$/.test(n)) w = n.replace(/ь$/, 'і');
  else if (/и$/.test(n)) w = n.replace(/и$/, 'ах');
  else if (/[бвгґджзклмнпрстфхцчшщ]$/.test(n)) w = n + 'і';
  return `${prep(n)} ${w}`;
}

export function km(a, b) {
  if (!a || !b || a.lat == null || b.lat == null) return null;
  const R = 6371, r = x => x * Math.PI / 180;
  const dLat = r(b.lat - a.lat), dLng = r(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const cityPath = c => `/${HUB}/${c.oblast}/${c.slug}`;
export const oblastPath = o => `/${HUB}/${o.slug || o}`;
export const visibleCities = doc => (doc.cities || []).filter(c => c.show);

// Сусідні населені пункти для перелінковки: найближчі за координатами, інакше з того ж району / області.
export function nearby(doc, city, n = 12) {
  const all = visibleCities(doc).filter(c => c.id !== city.id);
  const scored = all.map(c => {
    const d = km(city, c);
    const s = d != null ? d : (c.district && c.district === city.district ? 1000 : c.oblast === city.oblast ? 5000 : 1e9);
    return [s, c];
  }).filter(x => x[0] < 1e9).sort((a, b) => a[0] - b[0]);
  return scored.slice(0, n).map(x => x[1]);
}

// Області, що мають свою сторінку: увімкнені в адмінці (у їхньому порядку) або з видимими містами.
export function activeOblasts(doc) {
  const vis = visibleCities(doc);
  const on = (doc.oblasts || []).map(oblastBySlug).filter(Boolean);
  return [...on, ...OBLASTS.filter(o => !on.includes(o) && vis.some(c => c.oblast === o.slug))];
}
