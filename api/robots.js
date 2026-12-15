import { siteUrl, isMainHost } from '../lib/site.js';
export default {
  async fetch(req) {
    const base = siteUrl(req);
    const body = isMainHost(req)
      ? `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`
      : `User-agent: *\nDisallow: /\n`;
    return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
  }
};
