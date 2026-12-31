import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BASE_URL = 'https://prynceonline.github.io/Prynce/';
const catalogue = JSON.parse(readFileSync('public/catalogue.json', 'utf8'));
const outputDir = 'public/apps';

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function slugFor(entry) {
  return String(entry.id || entry.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function safePublicUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

mkdirSync(outputDir, { recursive: true });
const urls = [BASE_URL];

for (const entry of catalogue.entries || []) {
  const slug = slugFor(entry);
  if (!slug) continue;
  const url = new URL(`apps/${slug}/`, BASE_URL).href;
  const websiteUrl = safePublicUrl(entry.website);
  const androidReleaseUrl = safePublicUrl(entry.android_release);
  const websiteAvailable = entry.status === 'website_available' && websiteUrl;
  const status = androidReleaseUrl ? 'Free Android download available' : websiteAvailable ? 'Website available' : entry.status === 'project_listed' ? 'Project directory listing' : 'In development';
  const description = entry.description ? `${entry.description} ${androidReleaseUrl ? 'A public Android release is available.' : 'An Android download is not available to download yet.'}` : `${entry.name} — ${entry.category} project from PRYNCE. ${androidReleaseUrl ? 'A public Android release is available.' : websiteAvailable ? 'Open the official website from ACTIVE.' : 'This project is still in development and is not available to download yet.'}`;
  const actions = [
    androidReleaseUrl ? `<a class="action" href="${escapeHtml(androidReleaseUrl)}" rel="noopener noreferrer" download>Download Android app — free</a>` : '',
    websiteAvailable ? `<a class="action secondary" href="${escapeHtml(websiteUrl)}" rel="noopener noreferrer">Open official website</a>` : ''
  ].filter(Boolean).join('');
  const action = actions || (entry.status === 'project_listed' ? '<p class="notice">This is a project directory profile. A verified public website or release link has not yet been added.</p>' : '<p class="notice">This project is being prepared. A download link will appear here when a public release is available.</p>');
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: entry.name,
    description,
    url,
    isPartOf: { '@type': 'WebSite', name: 'ACTIVE by PRYNCE', url: BASE_URL }
  };
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escapeHtml(description)}">
<meta name="theme-color" content="#211b59">
<link rel="canonical" href="${url}">
<link rel="manifest" href="/Prynce/manifest.webmanifest">
<meta property="og:image" content="${BASE_URL}active-icon.svg">
<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="${escapeHtml(entry.name)} | ACTIVE by PRYNCE">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${BASE_URL}active-icon.svg">
<title>${escapeHtml(entry.name)} | ACTIVE by PRYNCE</title>
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(entry.name)} | ACTIVE by PRYNCE">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${url}">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
<style>
:root{color-scheme:light;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;background:#f6f6fb;color:#17172a}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px}
main{width:min(100%,680px);background:white;border:1px solid #e6e5ef;border-radius:24px;padding:clamp(24px,6vw,48px);box-shadow:0 18px 60px #211b5912}
.brand{font-weight:800;letter-spacing:.12em;color:#211b59;font-size:14px}.eyebrow{margin-top:44px;color:#6a6685;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
h1{font-size:clamp(32px,7vw,52px);line-height:1.05;letter-spacing:-.04em;margin:12px 0}
p{font-size:17px;line-height:1.65;color:#57566b}.status{display:inline-flex;border-radius:99px;background:#efeff8;color:#39345f;padding:8px 13px;font-size:13px;font-weight:700}
.action{display:inline-block;margin:20px 10px 0 0;padding:14px 20px;background:#211b59;color:white;border-radius:12px;text-decoration:none;font-weight:700}
.action.secondary{background:#eee9fb;color:#211b59}
.notice{padding:14px 16px;border-radius:12px;background:#f5f4fa;color:#55516f;font-size:14px}
.share-row{display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-top:22px}.share{border:0;border-radius:12px;padding:14px 20px;background:#eee9fb;color:#211b59;font:700 14px system-ui;cursor:pointer}.share:hover{background:#e2d9f8}.back{display:inline-block;color:#39345f;font-weight:650;text-decoration:none}
</style>
</head>
<body><main><div class="brand">ACTIVE <span style="font-weight:500;letter-spacing:0">by PRYNCE</span></div>
<div class="eyebrow">${escapeHtml(entry.category || 'App directory')}</div>
<h1>${escapeHtml(entry.name)}</h1>
<p>${escapeHtml(description)}</p>
<span class="status">${status}</span>
<div class="actions">${action}</div>
<div class="share-row"><button class="share" type="button" id="share-app">Share this app</button><a class="back" href="/Prynce/">← Back to ACTIVE app directory</a></div>
<script>
document.getElementById('share-app').addEventListener('click', async () => {
  const heading = document.querySelector('h1');
  const data = { title: document.title, text: heading.textContent + ' — Discover it on ACTIVE by PRYNCE.', url: window.location.href };
  try {
    if (navigator.share) await navigator.share(data);
    else if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(window.location.href);
      document.getElementById('share-app').textContent = 'Link copied';
    } else {
      window.prompt('Copy this app link', window.location.href);
    }
  } catch (error) {
    if (error && error.name !== 'AbortError') document.getElementById('share-app').textContent = 'Try sharing again';
  }
});
</script>
</main></body></html>`;
  const dir = join(outputDir, slug);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), html);
  urls.push(url);
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url => `  <url><loc>${escapeHtml(url)}</loc></url>`).join('\n')}
</urlset>
`;
writeFileSync('public/sitemap.xml', sitemap);
console.log(`Generated ${urls.length - 1} crawlable app pages and sitemap.xml`);
