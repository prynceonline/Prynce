import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-active-verification-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const expectedSecret = Deno.env.get("ACTIVE_VERIFICATION_WEBHOOK_SECRET");
  const suppliedSecret = req.headers.get("x-active-verification-secret") || "";
  if (!expectedSecret || suppliedSecret.length !== expectedSecret.length) {
    return json({ error: "Verification service authentication failed" }, 401);
  }
  const encoder = new TextEncoder();
  const [expectedDigest, suppliedDigest] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(expectedSecret)),
    crypto.subtle.digest("SHA-256", encoder.encode(suppliedSecret)),
  ]);
  const a = new Uint8Array(expectedDigest);
  const b = new Uint8Array(suppliedDigest);
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a[i] ^ b[i];
  if (mismatch !== 0) return json({ error: "Verification service authentication failed" }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 16000) return json({ error: "Request is too large" }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "A valid JSON request is required" }, 400);
  }

  const uploadId = typeof body.upload_id === "string" ? body.upload_id : "";
  const result = body.result;
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const hashPattern = /^[a-f0-9]{64}$/i;
  if (!uuidPattern.test(uploadId) || !["passed_checks", "failed_checks"].includes(String(result))) {
    return json({ error: "Invalid upload ID or verification result" }, 400);
  }
  const optionalText = (value: unknown, max = 180) =>
    typeof value === "string" ? value.slice(0, max) : null;
  const sha256 = optionalText(body.sha256, 64);
  const signer = optionalText(body.signer_certificate_sha256, 64);
  if ((sha256 && !hashPattern.test(sha256)) || (signer && !hashPattern.test(signer))) {
    return json({ error: "Invalid SHA-256 fingerprint" }, 400);
  }
  const fileSize = Number(body.file_size_bytes);
  if (!Number.isSafeInteger(fileSize) || fileSize < 1 || fileSize > 104857600) {
    return json({ error: "Invalid file size" }, 400);
  }

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Server configuration is incomplete" }, 500);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: upload, error: lookupError } = await admin.from("active_app_uploads")
    .select("id,file_size_bytes,status,sha256").eq("id", uploadId).maybeSingle();
  if (lookupError) return json({ error: "Could not locate the private upload" }, 500);
  if (!upload) return json({ error: "Private upload not found" }, 404);
  if (upload.status !== "pending") return json({ error: "Verification evidence can only be recorded for a pending upload" }, 409);
  if (upload.file_size_bytes !== fileSize) return json({ error: "Reported file size does not match the registered upload" }, 409);
  if (upload.sha256 && (!sha256 || upload.sha256.toLowerCase() !== sha256.toLowerCase())) {
    return json({ error: "APK checksum does not match the developer-registered upload checksum" }, 409);
  }

  const report = {
    workflow: "ACTIVE private APK verification",
    archive_integrity: body.archive_integrity === true,
    android_signature: body.android_signature === true,
    clamav_scan: body.clamav_scan === true,
    package_id: optionalText(body.package_id),
    version_code: optionalText(body.version_code, 40),
    version_name: optionalText(body.version_name, 80),
    note: "Automated screening evidence only. Not app approval or distribution authorization.",
  };
  if (result === "passed_checks" && (!report.archive_integrity || !report.android_signature || !report.clamav_scan || !sha256 || !signer)) {
    return json({ error: "A passed result requires archive, signature and malware checks plus both fingerprints" }, 400);
  }
  const { data, error } = await admin.from("active_app_upload_verification_runs").insert({
    upload_id: uploadId,
    result,
    package_id: report.package_id,
    version_code: report.version_code,
    version_name: report.version_name,
    file_size_bytes: fileSize,
    sha256,
    signer_certificate_sha256: signer,
    report,
  }).select("id,upload_id,result,created_at").single();
  if (error) return json({ error: "Could not record verification evidence" }, 500);
  return json({ verification: data, release_status: upload.status, public_download_enabled: false }, 201);
});
