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

export async function loadActiveCatalogue() {
  const [apps, releases] = await Promise.all([
    getRows('active_apps?select=id,slug,name,summary,description,category,icon_url,website_url,status&status=eq.approved&order=name.asc'),
    getRows('active_app_releases?select=id,app_id,version,platform,architecture,min_os_version,asset_url,asset_name,mime_type,file_size_bytes,sha256,release_notes,published_at&status=eq.published&order=published_at.desc')
  ]);

  const latest = new Map();
  for (const release of releases) {
    const current = latest.get(release.app_id);
    if (!current || new Date(release.published_at || 0) > new Date(current.published_at || 0)) {
      latest.set(release.app_id, release);
    }
  }

  return apps.map(app => {
    const release = latest.get(app.id);
    const downloadUrl = release?.platform === 'android' ? release.asset_url : null;
    return {
      id: app.slug,
      name: app.name,
      category: app.category,
      icon: '⬡',
      summary: app.summary,
      description: app.description,
      status: downloadUrl ? `Android ${release.version} available` : (app.website_url ? 'Website available' : 'Approved listing'),
      kind: 'Approved app',
      devices: ['This device', 'Tablet', ...(downloadUrl ? [] : [])],
      url: app.website_url || (release?.platform === 'web' ? release.asset_url : null),
      downloadUrl,
      releaseVersion: release?.version || null,
      releaseSha256: release?.sha256 || null,
      releaseSizeBytes: release?.file_size_bytes || null
    };
  });
}
