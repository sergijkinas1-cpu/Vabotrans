// Усі публічні сторінки сайту рендеряться тут із опублікованого контенту (SSR).
import { getPublished } from '../lib/content.js';
import { siteAssets, siteUrl, pageHeaders } from '../lib/site.js';
import { render, resolve } from '../public/shared/render.js';

export default {
  async fetch(req) {
    const url = new URL(req.url);
    const path = url.searchParams.get('path') ?? url.pathname;
    const { doc } = await getPublished();
    const { css, jsSrc } = siteAssets();
    const opts = { css, jsSrc, siteUrl: siteUrl(req), imgOpt: !!process.env.VERCEL };
    const route = resolve(doc, path);
    // ВЕЛИКІ літери в адресі: ведемо на ту саму сторінку малими (/LVIV → /lviv)
    if (!route && path !== path.toLowerCase() && resolve(doc, path.toLowerCase())) return new Response(null, { status: 301, headers: { Location: path.toLowerCase(), 'Cache-Control': 'public, max-age=3600' } });
    if (route && route.type === 'redirect') return new Response(null, { status: 301, headers: { Location: route.to, 'Cache-Control': 'public, max-age=3600' } });
    if (!route) return new Response(render(doc, { type: '404', path }, opts), { status: 404, headers: pageHeaders(req) });
    return new Response(render(doc, route, opts), { status: 200, headers: pageHeaders(req) });
  }
};
