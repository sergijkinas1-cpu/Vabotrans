// sitemap.xml будується з опублікованого контенту: головна, техніка, видимі міста і техніка в кожному місті.
import { getPublished } from '../lib/content.js';
import { siteUrl, pageHeaders } from '../lib/site.js';
import { cityPath, visibleCities } from '../public/shared/geo.js';
import { esc } from '../public/shared/render.js';

export default {
  async fetch(req) {
    const { doc, at } = await getPublished();
    const base = siteUrl(req);
    const d = new Date(at || Date.now()).toISOString().slice(0, 10);
    const vis = visibleCities(doc);
    const urls = [['/', '1.0']];
    doc.equipment.cards.filter(c => c.slug).forEach(c => urls.push(['/' + c.slug, '0.9']));
    if (vis.length) urls.push(['/mista', '0.7']);
    vis.forEach(c => urls.push([cityPath(c), '0.8']));
    vis.forEach(c => doc.equipment.cards.filter(k => k.slug).forEach(k => urls.push([cityPath(c) + '/' + k.slug, '0.7'])));
    urls.push(['/polityka-konfidentsiinosti', '0.3'], ['/publichna-oferta', '0.3']);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p]) => `<url><loc>${esc(base + u)}</loc><lastmod>${d}</lastmod><priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`;
    const h = pageHeaders(req, { 'Content-Type': 'application/xml; charset=utf-8' });
    delete h['Content-Security-Policy'];
    return new Response(xml, { headers: h });
  }
};
