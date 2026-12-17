// Заявки з форми сайту → Telegram. Токен бота лише тут, на сервері (змінні Vercel):
//   TELEGRAM_BOT_TOKEN — токен від @BotFather
//   TELEGRAM_CHAT_ID   — куди слати (id чату/групи; кілька — через кому)
// Захист від спаму: приховане поле-пастка, мінімальний час заповнення,
// перевірка адреси сайту (Origin), ліміт заявок з однієї IP.

const RATE_MAX = 5;                 // заявок
const RATE_WINDOW = 10 * 60 * 1000; // за 10 хвилин з однієї IP
const MIN_FILL_MS = 2500;           // швидше людина форму не заповнить
const hits = new Map();             // ip → [час заявок] (в межах одного екземпляра функції)

const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});
const escHtml = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function clientIp(req) {
  const f = req.headers.get('x-forwarded-for');
  return (f ? f.split(',')[0] : req.headers.get('x-real-ip') || '').trim() || 'unknown';
}
function limited(ip, now = Date.now()) {
  const list = (hits.get(ip) || []).filter(t => now - t < RATE_WINDOW);
  if (list.length >= RATE_MAX) { hits.set(ip, list); return true; }
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < RATE_WINDOW)) hits.delete(k);
  return false;
}
const hostOf = u => { try { return new URL(u).host.toLowerCase(); } catch { return ''; } };

// Нормалізуємо номер до +380XXXXXXXXX (так Telegram робить його клікабельним)
export function normPhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('380')) d = d.slice(3);
  else if (d.startsWith('80') && d.length === 11) d = d.slice(2);
  else if (d.startsWith('0') && d.length === 10) d = d.slice(1);
  return /^\d{9}$/.test(d) ? '+380' + d : '';
}

export function buildText({ name, phone, page }) {
  return [
    '<b>Нова заявка з VaboTrans</b>',
    '',
    `Ім'я: ${escHtml(name)}`,
    `Телефон: ${escHtml(phone)}`,
    `URL сторінки: ${escHtml(page)}`
  ].join('\n');
}

export default {
  async fetch(req) {
    if (req.method !== 'POST') return json(405, { ok: false });
    const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').toLowerCase();
    const origin = req.headers.get('origin');
    if (!origin || hostOf(origin) !== host) return json(403, { ok: false });

    let b;
    try {
      const raw = await req.text();
      if (raw.length > 4000) return json(413, { ok: false });
      b = JSON.parse(raw);
    } catch { return json(400, { ok: false }); }

    // Бот: заповнив пастку або відправив миттєво. Відповідаємо «ок», щоб не підказувати.
    if (b.website || !(Number(b.t) >= MIN_FILL_MS)) return json(200, { ok: true });

    const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const phone = normPhone(b.phone);
    if (name.length < 2 || !phone) return json(422, { ok: false, error: 'invalid' });

    if (limited(clientIp(req))) return json(429, { ok: false, error: 'rate' });

    // Адреса сторінки: лише цей сайт; інакше — Referer; інакше — головна
    let page = String(b.page || '');
    if (hostOf(page) !== host) page = hostOf(req.headers.get('referer')) === host ? req.headers.get('referer') : origin + '/';
    page = page.slice(0, 500);

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chats = String(process.env.TELEGRAM_CHAT_ID || '').split(',').map(s => s.trim()).filter(Boolean);
    if (!token || !chats.length) { console.error('lead: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID не задані'); return json(500, { ok: false, error: 'config' }); }

    const text = buildText({ name, phone, page });
    const results = await Promise.all(chats.map(async chat_id => {
      try {
        const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ chat_id, text, parse_mode: 'HTML' }),
          signal: AbortSignal.timeout(8000)
        });
        if (!r.ok) console.error('lead: telegram', r.status, (await r.text()).slice(0, 300));
        return r.ok;
      } catch (e) { console.error('lead: telegram', e.message); return false; }
    }));
    return results.some(Boolean) ? json(200, { ok: true }) : json(502, { ok: false, error: 'send' });
  }
};
