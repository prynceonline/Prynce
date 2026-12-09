import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

async function authorized(req: Request): Promise<boolean> {
  const expected = Deno.env.get("ACTIVE_VERIFICATION_WEBHOOK_SECRET") || "";
  const supplied = req.headers.get("x-active-verification-secret") || "";
  if (!expected || !supplied || expected.length !== supplied.length) return false;
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
    crypto.subtle.digest("SHA-256", encoder.encode(supplied)),
  ]);
  const left = new Uint8Array(a);
  const right = new Uint8Array(b);
  let mismatch = 0;
  for (let i = 0; i < left.length; i++) mismatch |= left[i] ^ right[i];
  return mismatch === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!await authorized(req)) return json({ error: "Verification service authentication failed" }, 401);

  let body: { upload_id?: string };
  try {
    const raw = await req.text();
    if (raw.length > 2000) return json({ error: "Request is too large" }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "A valid JSON request is required" }, 400);
  }
  const uploadId = typeof body.upload_id === "string" ? body.upload_id : "";
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(uploadId)) return json({ error: "Invalid upload ID" }, 400);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server configuration is incomplete" }, 500);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: upload, error } = await admin.from("active_app_uploads")
    .select("id,developer_id,storage_path,file_size_bytes,sha256,status")
    .eq("id", uploadId)
    .maybeSingle();
  if (error) return json({ error: "Could not locate the private upload" }, 500);
  if (!upload) return json({ error: "Private upload not found" }, 404);
  if (upload.status !== "pending") return json({ error: "Only pending uploads can enter verification" }, 409);
  if (!upload.sha256 || !/^[a-f0-9]{64}$/i.test(upload.sha256)) {
    return json({ error: "This upload has no registered SHA-256 checksum. Re-upload the APK through the updated Developer Hub before verification." }, 409);
  }
  if (!upload.storage_path || !upload.storage_path.startsWith(upload.developer_id + "/")) {
    return json({ error: "Private object path is not scoped to the upload owner" }, 409);
  }

  const { data: signed, error: signError } = await admin.storage
    .from("active-app-releases")
    .createSignedUrl(upload.storage_path, 600);
  if (signError || !signed?.signedUrl) return json({ error: "Could not create a short-lived private download URL" }, 500);
  return json({
    upload_id: upload.id,
    file_size_bytes: upload.file_size_bytes,
    sha256: upload.sha256.toLowerCase(),
    signed_url: signed.signedUrl,
    expires_in_seconds: 600,
    public_download_enabled: false,
  });
});
