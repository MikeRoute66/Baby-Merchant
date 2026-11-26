const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control": "no-store",
};

function reply(status: number, error?: string) {
  return Response.json(error ? { error } : { ok: true }, { status, headers });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return reply(405, "Use POST.");

  const input = await request.json().catch(() => null);
  const username = typeof input?.username === "string" ? input.username.trim().toLowerCase() : "";
  const password = input?.password;
  if (!/^[a-z0-9_-]{2,20}$/.test(username) || typeof password !== "string" ||
      password.length < 8 || new TextEncoder().encode(password).length > 72) {
    return reply(400, "Use 2–20 letters, digits, underscores or hyphens and a password of 8–72 bytes.");
  }

  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) return reply(503, "Registration is temporarily unavailable.");
  const response = await fetch(Deno.env.get("SUPABASE_URL") + "/auth/v1/admin/users", {
    method: "POST",
    headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ email: username + "@babymerchant.invalid", password, email_confirm: true }),
  }).catch(() => null);

  if (response?.ok) return reply(201);
  const body = await response?.json().catch(() => null);
  if (body?.error_code === "email_exists" || body?.error_code === "user_already_exists") {
    return reply(409, "That username is already taken.");
  }
  return reply(503, "Registration is temporarily unavailable.");
});
