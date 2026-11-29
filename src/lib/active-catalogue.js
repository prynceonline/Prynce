// Public, read-only ACTIVE catalogue client.
// The publishable key is designed for browser use; RLS remains the security boundary.
// Never place a Supabase service-role key in this file or any VITE_ variable.
const SUPABASE_URL = 'https://hgpiiwigenzggopznpwk.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_8W01g_xTbZJa4yw9VsFBMQ_UnW4OtDh';

const headers = {
  apikey: SUPABASE_PUBLISHABLE_KEY,
  Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
  Accept: 'application/json'
};

async function getRows(path) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { headers });
  if (!response.ok) throw new Error(`ACTIVE catalogue request failed (${response.status})`);
  return response.json();
}

async function searchRows(searchQuery) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/active_search_catalogue`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ search_query: searchQuery, category_filter: null, result_limit: 60 })
  });
  if (!response.ok) throw new Error(`ACTIVE search request failed (${response.status})`);
  return response.json();
}

export async function loadActiveCatalogue(searchQuery = '') {
  const normalizedQuery = searchQuery.trim();
  const [apps, releases] = await Promise.all([
    normalizedQuery
      ? searchRows(normalizedQuery)
      : getRows('active_apps?select=id,slug,name,summary,description,category,icon_url,website_url,status&status=eq.approved&order=name.asc'),
    getRows('active_app_releases?select=id,app_id,version,platform,architecture,min_os_version,asset_url,asset_name,mime_type,file_size_bytes,sha256,release_notes,published_at&status=eq.published&order=published_at.desc')
  ]);

  const latestAndroid = new Map();
  const latestWeb = new Map();
  for (const release of releases) {
    const target = release.platform === 'android' ? latestAndroid : latestWeb;
    const current = target.get(release.app_id);
    if (!current || new Date(release.published_at || 0) > new Date(current.published_at || 0)) {
      target.set(release.app_id, release);
    }
  }

  return apps.map(app => {
    const androidRelease = latestAndroid.get(app.id);
    const webRelease = latestWeb.get(app.id);
    const downloadUrl = androidRelease?.asset_url || null;
    return {
      id: app.slug,
      name: app.name,
      category: app.category,
      icon: '⬡',
      summary: app.summary,
      description: app.description,
      status: downloadUrl ? `Android ${androidRelease.version} available` : (app.website_url ? 'Website available' : 'Approved listing'),
      kind: 'Approved app',
      devices: app.website_url ? ['This device', 'Any browser', 'Android', 'iPhone / iPad', 'Windows', 'macOS', 'Linux', 'Tablet'] : ['This device', 'Tablet'],
      url: app.website_url || webRelease?.asset_url || null,
      downloadUrl,
      releaseVersion: androidRelease?.version || webRelease?.version || null,
      releaseSha256: androidRelease?.sha256 || webRelease?.sha256 || null,
      releaseSizeBytes: androidRelease?.file_size_bytes || webRelease?.file_size_bytes || null
    };
  });
}
