import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://prynceonline.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  if (!token || token === authorization) return json({ error: "Sign in is required" }, 401);

  let body: { confirm?: string };
  try {
    const raw = await req.text();
    if (raw.length > 1000) return json({ error: "Request is too large" }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "A valid confirmation request is required" }, 400);
  }
  if (body.confirm !== "DELETE") return json({ error: "Type DELETE to confirm account removal" }, 400);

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

  const { data: uploads, error: uploadsError } = await admin
    .from("active_app_uploads")
    .select("storage_path")
    .eq("developer_id", userData.user.id);
  if (uploadsError) return json({ error: "Could not prepare private upload cleanup; account was not deleted" }, 500);

  const paths = (uploads || []).map((item) => item.storage_path).filter(Boolean);
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await admin.storage.from("active-app-releases").remove(paths.slice(i, i + 100));
    if (error) return json({ error: "Private release files could not be removed; account was not deleted" }, 500);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userData.user.id);
  if (deleteError) return json({ error: "Account deletion could not be completed" }, 500);

  return json({ deleted: true, message: "Your ACTIVE developer account and associated submissions and private upload records have been deleted." });
});
