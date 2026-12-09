import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Vary": "Origin",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) return json({ error: "Sign in is required" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Server configuration is incomplete" }, 500);

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !userData.user) return json({ error: "Your session is invalid or expired" }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: adminRow, error: adminError } = await admin
    .from("active_admins")
    .select("user_id,role,is_active")
    .eq("user_id", userData.user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (adminError) return json({ error: "Administrator access check failed" }, 500);
  if (!adminRow) return json({ error: "This account is not an ACTIVE administrator" }, 403);

  if (req.method === "GET") {
    const [submissionsResult, uploadsResult, auditResult, verificationResult] = await Promise.all([
      admin.from("active_app_submissions")
        .select("id,developer_id,app_name,summary,package_id,category,website_url,source_repository,notes,status,reviewer_notes,created_at,reviewed_at")
        .order("created_at", { ascending: false }).limit(100),
      admin.from("active_app_uploads")
        .select("id,submission_id,developer_id,original_file_name,file_size_bytes,mime_type,sha256,status,created_at,verified_at")
        .order("created_at", { ascending: false }).limit(100),
      admin.from("active_admin_audit")
        .select("id,actor_id,action,resource_id,before_state,after_state,created_at")
        .order("created_at", { ascending: false }).limit(30),
      admin.from("active_app_upload_verification_runs")
        .select("id,upload_id,result,package_id,version_code,version_name,file_size_bytes,sha256,signer_certificate_sha256,created_at")
        .order("created_at", { ascending: false }).limit(100),
    ]);
    if (submissionsResult.error || uploadsResult.error || auditResult.error || verificationResult.error) {
      return json({ error: "Could not load the moderation dashboard" }, 500);
    }
    return json({
      role: adminRow.role,
      submissions: submissionsResult.data || [],
      uploads: uploadsResult.data || [],
      audit: auditResult.data || [],
      verifications: verificationResult.data || [],
    });
  }

  let body: { action?: string; submission_id?: string; status?: string; reviewer_notes?: string };
  try {
    const raw = await req.text();
    if (raw.length > 12000) return json({ error: "Request is too large" }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "A valid JSON request is required" }, 400);
  }

  if (body.action !== "review_submission" || !body.submission_id || !body.status) {
    return json({ error: "Unsupported moderation action" }, 400);
  }
  if (!["under_review", "approved", "rejected"].includes(body.status)) {
    return json({ error: "Invalid review status" }, 400);
  }
  const notes = typeof body.reviewer_notes === "string" ? body.reviewer_notes.slice(0, 4000) : null;
  const { data, error } = await admin.rpc("active_admin_review_submission", {
    p_actor_id: userData.user.id,
    p_submission_id: body.submission_id,
    p_status: body.status,
    p_reviewer_notes: notes,
  });
  if (error) return json({ error: error.message.includes("not found") ? "Submission not found" : "Review action could not be completed" }, 400);
  return json({ submission: data });
});
