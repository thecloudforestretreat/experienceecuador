import {schema,createLead,REF,newReference} from "../lib/referrals.mjs";
/**
 * Cloudflare Pages Function: /api/contact-submit
 *
 * What it does:
 * 1) Verifies Cloudflare Turnstile token server-side
 * 2) Forwards the sanitized payload to your Google Apps Script Web App
 * 3) Returns the Apps Script JSON back to the browser
 *
 * Required env vars:
 * - TURNSTILE_SECRET
 * - GAS_CONTACT_URL
 *
 * Optional:
 * - ALLOW_ORIGIN (defaults to https://experienceecuador.com)
 */

function jsonResponse(data, status = 200, origin = null) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };

  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }

  return new Response(JSON.stringify(data), { status, headers });
}

function getClientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "";
}

async function verifyTurnstile({ token, ip, secret }) {
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);

  const resp = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: form
  });

  const data = await resp.json().catch(() => ({}));
  return data;
}

export async function onRequestOptions({ env }) {
  const allowOrigin = env.ALLOW_ORIGIN || "https://experienceecuador.com";
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": allowOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Accept",
      "Access-Control-Max-Age": "86400"
    }
  });
}

export async function onRequestGet({ env }) {
  const allowOrigin = env.ALLOW_ORIGIN || "https://experienceecuador.com";
  return jsonResponse(
    {
      ok: false,
      code: "method_not_allowed",
      message: "Use POST for /api/contact-submit."
    },
    405,
    allowOrigin
  );
}

export const isGuestContact = interests => ["Trip Planning","Exploring","Planificación de viaje","Exploración"].includes(String(interests||""));

export async function onRequestPost({ request, env }) {
  const allowOrigin = env.ALLOW_ORIGIN || "https://experienceecuador.com";
  if(request.headers.get("Origin")!==new URL(request.url).origin)return jsonResponse({ok:false},403,allowOrigin);
  if(Number(request.headers.get("Content-Length")||0)>24000)return jsonResponse({ok:false},413,allowOrigin);

  if (!env.TURNSTILE_SECRET) {
    return jsonResponse({ ok: false, code: "missing_env", message: "TURNSTILE_SECRET is not set." }, 500, allowOrigin);
  }
  if (!env.GAS_CONTACT_URL) {
    return jsonResponse({ ok: false, code: "missing_env", message: "GAS_CONTACT_URL is not set." }, 500, allowOrigin);
  }

  let payload = {};
  try {
    const ct = (request.headers.get("Content-Type") || "").toLowerCase();
    if (ct.includes("application/json")) {
      const raw=await request.text();if(raw.length>24000)return jsonResponse({ok:false},413,allowOrigin);payload=JSON.parse(raw);
    } else {
      const form = await request.formData();
      payload = Object.fromEntries(form.entries());
    }
  } catch (e) {
    return jsonResponse({ ok: false, code: "bad_request", message: "Invalid request body." }, 400, allowOrigin);
  }

  const token = String(payload.turnstile_token || payload["cf-turnstile-response"] || "").trim();
  if (!token) {
    return jsonResponse({ ok: false, code: "missing_turnstile", message: "Turnstile token is missing." }, 400, allowOrigin);
  }

  const ip = getClientIp(request);
  const ua = request.headers.get("User-Agent") || "";

  const ver = await verifyTurnstile({ token, ip, secret: env.TURNSTILE_SECRET });
  if (!ver || ver.success !== true || ver.hostname!==new URL(request.url).hostname) {
    return jsonResponse(
      {
        ok: false,
        code: "turnstile_failed",
        message: "Turnstile verification failed.",
        turnstile: ver || null
      },
      403,
      allowOrigin
    );
  }

  if(!REF.test(payload.reference||""))payload.reference=newReference();
  const forward = {
    reference:payload.reference,
    client_submission_id:String(payload.client_submission_id||payload.reference),
    first_name: String(payload.first_name || ""),
    last_name: String(payload.last_name || ""),
    email: String(payload.email || ""),
    phone: String(payload.phone || ""),
    interests: String(payload.interests || ""),
    notes: String(payload.notes || ""),
    how_did_you_hear_about_us: String(payload.how_did_you_hear_about_us || ""),
    language: String(payload.language || "en"),
    source: String(payload.source || "EE Contact"),
    user_agent: String(payload.user_agent || ua),
    "ip_best-effort": String(payload["ip_best-effort"] || ip),
    status: String(payload.status || "New"),
    first_touch_source: String(payload.first_touch_source || ""),
    first_touch_medium: String(payload.first_touch_medium || ""),
    first_touch_campaign: String(payload.first_touch_campaign || ""),
    first_touch_term: String(payload.first_touch_term || ""),
    first_touch_content: String(payload.first_touch_content || ""),
    first_landing_page: String(payload.first_landing_page || ""),
    first_referrer: String(payload.first_referrer || ""),
    first_touch_at: String(payload.first_touch_at || ""),
    last_touch_source: String(payload.last_touch_source || ""),
    last_touch_medium: String(payload.last_touch_medium || ""),
    last_touch_campaign: String(payload.last_touch_campaign || ""),
    last_touch_term: String(payload.last_touch_term || ""),
    last_touch_content: String(payload.last_touch_content || ""),
    last_landing_page: String(payload.last_landing_page || ""),
    last_referrer: String(payload.last_referrer || ""),
    last_touch_at: String(payload.last_touch_at || ""),
    first_gclid: String(payload.first_gclid || ""),
    last_gclid: String(payload.last_gclid || ""),
    first_gbraid: String(payload.first_gbraid || ""),
    last_gbraid: String(payload.last_gbraid || ""),
    first_wbraid: String(payload.first_wbraid || ""),
    last_wbraid: String(payload.last_wbraid || ""),
    first_fbclid: String(payload.first_fbclid || ""),
    last_fbclid: String(payload.last_fbclid || ""),
    first_msclkid: String(payload.first_msclkid || ""),
    last_msclkid: String(payload.last_msclkid || ""),
    first_ttclid: String(payload.first_ttclid || ""),
    last_ttclid: String(payload.last_ttclid || ""),
    current_page: String(payload.current_page || "")
  };

  // A successful prior save is the receipt for a lost browser response; do not notify twice.
  if(isGuestContact(forward.interests)&&env.EE_REFERRALS_DB)try{
    await schema(env.EE_REFERRALS_DB);
    const prior=await env.EE_REFERRALS_DB.prepare('SELECT reference FROM ee_referral_leads WHERE reference=?').bind(payload.reference).first();
    if(prior)return jsonResponse({ok:true,reference:prior.reference,referral_saved:true,duplicate:true},200,allowOrigin);
  }catch{}

  let gasJson = null;
  try {
    const gasResp = await fetch(env.GAS_CONTACT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(forward)
    });

    const text = await gasResp.text();
    try {
      gasJson = JSON.parse(text);
    } catch {
      gasJson = {
        ok: false,
        code: "gas_non_json",
        message: "Apps Script did not return JSON.",
        raw: text.slice(0, 500)
      };
    }
  } catch (e) {
    return jsonResponse(
      { ok: false, code: "gas_fetch_failed", message: String(e && e.message ? e.message : e) },
      502,
      allowOrigin
    );
  }

  if(gasJson && gasJson.ok === true && isGuestContact(forward.interests)) {
    try {
      await schema(env.EE_REFERRALS_DB);
      const lead=await createLead(env.EE_REFERRALS_DB,{...payload,name:[forward.first_name,forward.last_name].filter(Boolean).join(" "),email:forward.email,phone:forward.phone,request:forward.notes||forward.interests,channel:"website_form",language:forward.language},"website","contact:"+(payload.reference||gasJson.inquiry_id||crypto.randomUUID()));
      gasJson={...gasJson,reference:lead.reference,referral_saved:true};
    } catch { gasJson={...gasJson,reference:payload.reference,referral_saved:false}; }
  }
  return jsonResponse(gasJson, 200, allowOrigin);
}

export async function onRequest({ request, env, next }) {
  const method = (request.method || "GET").toUpperCase();
  if (method === "GET") return onRequestGet({ env });
  if (method === "OPTIONS") return onRequestOptions({ env });
  if (method === "POST") return onRequestPost({ request, env });

  const allowOrigin = env.ALLOW_ORIGIN || "https://experienceecuador.com";
  return jsonResponse(
    { ok: false, code: "method_not_allowed", message: "Only POST is supported for /api/contact-submit." },
    405,
    allowOrigin
  );
}
