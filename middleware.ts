import { next } from '@vercel/edge';

/**
 * Social-unfurl for shared clan links. The site is a client-rendered SPA with a
 * single static index.html, so a crawler (WhatsApp, X, Facebook, Slack, …) that
 * doesn't run JS would only ever see the generic homepage card. This edge
 * middleware intercepts `/clan/:tag` for those crawlers and returns HTML with
 * per-clan Open Graph tags, while real visitors fall through to the SPA (which
 * renders the human clan page at the same URL).
 */
export const config = { matcher: '/clan/:tag*' };

const API_URL = (process.env.VITE_API_URL || 'https://api.skylinesport.in').replace(/\/+$/, '');
const SITE = 'https://skylinesport.in';
const OG_IMAGE = `${SITE}/og-image.png`;

// The link-preview crawlers (not real browsers). Humans get next() → the SPA.
const BOTS =
  /facebookexternalhit|Facebot|Twitterbot|Slackbot|WhatsApp|LinkedInBot|Discordbot|TelegramBot|Pinterest|redditbot|Googlebot|bingbot|Applebot|SkypeUriPreview|vkShare|Embedly|Iframely|W3C_Validator|Google-InspectionTool/i;

const EMBLEM: Record<string, string> = {
  phoenix: '🔥', wolf: '🐺', lion: '🦁', dragon: '🐉', cobra: '🐍', eagle: '🦅',
};

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export default async function middleware(req: Request) {
  const ua = req.headers.get('user-agent') || '';
  if (!BOTS.test(ua)) return next(); // real visitor → the SPA renders the page

  const url = new URL(req.url);
  const tag = decodeURIComponent(url.pathname.split('/')[2] || '').toUpperCase();
  const pageUrl = `${SITE}/clan/${encodeURIComponent(tag)}`;

  let title = 'Join a clan on SkyLinEsport';
  let desc = 'Team up, climb the ranks and run tournaments together on SkyLinEsport.';
  try {
    const r = await fetch(`${API_URL}/clans/by-tag/${encodeURIComponent(tag)}`, {
      headers: { accept: 'application/json' },
    });
    if (r.ok) {
      const c = (await r.json()) as {
        name: string; tag: string; emblem: string; level: number; member_count: number; motto?: string | null;
      };
      const glyph = EMBLEM[c.emblem] || '🛡️';
      title = `${glyph} [${c.tag}] ${c.name} — Level ${c.level} clan`;
      const bits = [`${c.member_count} member${c.member_count === 1 ? '' : 's'}`];
      if (c.motto) bits.push(c.motto);
      desc = `${bits.join(' · ')} — on SkyLinEsport. Get the app to join.`;
    }
  } catch {
    // Backend unreachable — fall back to the generic clan copy above.
  }

  const html = `<!doctype html><html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(pageUrl)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="SkyLinEsport">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(pageUrl)}">
<meta property="og:image" content="${OG_IMAGE}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${OG_IMAGE}">
</head><body>
<h1>${esc(title)}</h1>
<p>${esc(desc)}</p>
<p><a href="${esc(pageUrl)}">Open ${esc(tag)} on SkyLinEsport</a></p>
</body></html>`;

  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // Cache previews at the edge so repeated unfurls don't hammer the API.
      'cache-control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400',
    },
  });
}
