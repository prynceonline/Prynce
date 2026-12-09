import { createClient } from "https://esm.sh/@supabase/supabase-js@2.119.2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const slugify = (value: string) => value.toLowerCase().normalize("NFKD")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Sign in is required" }, 401);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Server configuration is incomplete" }, 503);

  const auth = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: authError } = await auth.auth.getUser(token);
  if (authError || !userData.user) return json({ error: "Your session is invalid or expired" }, 401);

  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: adminRow, error: adminError } = await db.from("active_admins")
    .select("role,is_active").eq("user_id", userData.user.id).eq("is_active", true).maybeSingle();
  if (adminError || !adminRow || adminRow.role !== "owner") {
    return json({ error: "ACTIVE owner access is required to publish a release" }, 403);
  }

  let body: { upload_id?: string; version?: string; release_notes?: string };
  try {
    const raw = await req.text();
    if (raw.length > 5000) return json({ error: "Request too large" }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Valid JSON is required" }, 400);
  }
  if (!body.upload_id || !/^[0-9a-f-]{36}$/i.test(body.upload_id)) {
    return json({ error: "A valid upload ID is required" }, 400);
  }
  const version = (body.version || "").trim();
  if (!/^[0-9A-Za-z][0-9A-Za-z.+_-]{0,39}$/.test(version)) {
    return json({ error: "Enter a valid release version (for example 1.0.0)" }, 400);
  }

  const { data: upload, error: uploadError } = await db.from("active_app_uploads")
    .select("id,submission_id,developer_id,storage_path,original_file_name,file_size_bytes,mime_type,sha256,status")
    .eq("id", body.upload_id).maybeSingle();
  if (uploadError || !upload) return json({ error: "Upload record not found" }, 404);
  if (upload.status !== "pending") return json({ error: "This upload has already been reviewed" }, 409);
  if (upload.mime_type !== "application/vnd.android.package-archive" ||
      upload.file_size_bytes < 1 || upload.file_size_bytes > 104857600) {
    return json({ error: "The uploaded file does not meet the APK size or type requirements" }, 422);
  }
  if (!upload.sha256 || !/^[a-f0-9]{64}$/i.test(upload.sha256)) {
    return json({ error: "A registered SHA-256 checksum is required. Re-upload this APK through the updated Developer Hub." }, 409);
  }

  const { data: submission, error: submissionError } = await db.from("active_app_submissions")
    .select("id,developer_id,app_name,summary,notes,status,package_id")
    .eq("id", upload.submission_id).eq("developer_id", upload.developer_id).maybeSingle();
  if (submissionError || !submission || submission.status !== "approved") {
    return json({ error: "Approve the app submission before publishing its APK" }, 409);
  }

  // A ZIP/manifest check alone is not a release verification. Require the separate
  // CI evidence record for this exact upload and its exact registered checksum.
  const { data: verification, error: verificationError } = await db
    .from("active_app_upload_verification_runs")
    .select("id,result,package_id,sha256,signer_certificate_sha256,report,created_at")
    .eq("upload_id", upload.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (verificationError) return json({ error: "APK verification evidence is unavailable; release publication is blocked" }, 503);
  if (!verification || verification.result !== "passed_checks" || !verification.sha256 ||
      verification.sha256.toLowerCase() !== upload.sha256.toLowerCase() ||
      !verification.signer_certificate_sha256 ||
      verification.report?.archive_integrity !== true ||
      verification.report?.android_signature !== true ||
      verification.report?.clamav_scan !== true) {
    return json({ error: "A passing archive, Android signature and malware-scan report for this exact APK is required before publication" }, 409);
  }
  if (submission.package_id && verification.package_id !== submission.package_id) {
    return json({ error: "APK package ID does not match the approved app submission" }, 409);
  }

  const slug = (slugify(submission.app_name) || "app") + "-" + submission.id.replaceAll("-", "");
  const { data: app, error: appError } = await db.from("active_apps")
    .select("id,status,developer_id").eq("slug", slug).eq("developer_id", upload.developer_id).maybeSingle();
  if (appError || !app || app.status !== "approved") {
    return json({ error: "The approved app record could not be matched to this submission" }, 409);
  }

  const { data: file, error: fileError } = await db.storage.from("active-app-releases").download(upload.storage_path);
  if (fileError || !file) return json({ error: "The stored APK could not be retrieved for verification" }, 422);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes.byteLength !== Number(upload.file_size_bytes)) {
    return json({ error: "APK file size does not match its upload record" }, 422);
  }
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const sha256 = Array.from(new Uint8Array(digest)).map(v => v.toString(16).padStart(2, "0")).join("");
  if (upload.sha256.toLowerCase() !== sha256 ||
      verification.sha256.toLowerCase() !== sha256) {
    return json({ error: "APK integrity check failed: SHA-256 does not match the verified upload" }, 422);
  }

  const releaseId = crypto.randomUUID();
  const assetUrl = supabaseUrl + "/functions/v1/active-app-download?release=" +
    releaseId + "&path=" + encodeURIComponent(upload.storage_path);
  const { error: updateError } = await db.from("active_app_uploads")
    .update({ status: "verified", sha256, verified_at: new Date().toISOString() })
    .eq("id", upload.id).eq("status", "pending");
  if (updateError) return json({ error: "The verified upload could not be marked ready" }, 500);

  const { data: release, error: releaseError } = await db.from("active_app_releases").insert({
    id: releaseId,
    app_id: app.id,
    version,
    platform: "android",
    asset_url: assetUrl,
    asset_name: upload.original_file_name,
    mime_type: upload.mime_type,
    file_size_bytes: upload.file_size_bytes,
    sha256,
    release_notes: (body.release_notes || submission.notes || "Initial Android release").slice(0, 4000),
    status: "published",
    published_at: new Date().toISOString(),
  }).select("id,app_id,version,platform,asset_name,mime_type,file_size_bytes,sha256,status,published_at").single();

  if (releaseError) {
    await db.from("active_app_uploads")
      .update({ status: "pending", verified_at: null }).eq("id", upload.id);
    return json({ error: "Release record could not be created; upload was returned to pending review" }, 500);
  }
  return json({ release }, 201);
});
