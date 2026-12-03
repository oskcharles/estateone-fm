// Neivio marketing site (www.neivio.com).
// - Redirects the apex (neivio.com) and any non-www host on neivio.com to https://www.neivio.com.
// - POST /api/lead stores a cost-review request in the LEADS KV namespace.
// - Everything else is served from ./public.

const CANONICAL = "www.neivio.com";
const MAX = { name: 120, role: 60, condo: 160, units: 10, email: 200, phone: 40, message: 4000, page: 300 };

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.hostname === "neivio.com") {
      url.hostname = CANONICAL;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === "/api/lead") {
      if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
      return handleLead(req, env);
    }

    const res = await env.ASSETS.fetch(req);
    return withHeaders(res, url.pathname);
  },
};

async function handleLead(req, env) {
  let body;
  try { body = await req.json(); } catch { return json({ error: "Bad request." }, 400); }
  if (typeof body !== "object" || !body) return json({ error: "Bad request." }, 400);

  // honeypot: bots fill hidden fields. Pretend success.
  if (body.website) return json({ ok: true });

  const lead = {};
  for (const [k, max] of Object.entries(MAX)) {
    lead[k] = String(body[k] ?? "").trim().slice(0, max);
  }
  if (!lead.name || !lead.role) return json({ error: "Please fill in your name and role." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) return json({ error: "Please enter a valid email." }, 400);
  if (body.consent !== true) return json({ error: "Please tick the consent box." }, 400);

  if (!env.LEADS) return json({ error: "We couldn't save your request right now." }, 503);

  const at = new Date().toISOString();
  const id = `${at}_${crypto.randomUUID().slice(0, 8)}`;
  const record = { ...lead, consent: true, at, country: req.cf?.country || "", ua: (req.headers.get("user-agent") || "").slice(0, 200) };
  await env.LEADS.put(`lead:${id}`, JSON.stringify(record), {
    metadata: { name: lead.name, condo: lead.condo, email: lead.email, at },
  });
  return json({ ok: true });
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function withHeaders(res, pathname) {
  const r = new Response(res.body, res);
  if (r.ok && /\.(css|js|png|svg|webmanifest|ico|woff2)$/.test(pathname)) {
    r.headers.set("cache-control", "public, max-age=86400, stale-while-revalidate=604800");
  }
  r.headers.set("x-content-type-options", "nosniff");
  r.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  r.headers.set("x-frame-options", "DENY");
  r.headers.set("permissions-policy", "camera=(), microphone=(), geolocation=()");
  r.headers.set("strict-transport-security", "max-age=31536000");
  return r;
}
