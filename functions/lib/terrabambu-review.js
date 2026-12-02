const root = '/proposals/terrabambu/';
const spanish = '/es/propuestas/terrabambu/';
const cookie = '__Host-terrabambu-review';
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const lifetime = 8 * 60 * 60;
const policy = "default-src 'self'; img-src 'self' https: data:; style-src 'self' 'unsafe-inline'; script-src 'self' https://challenges.cloudflare.com https://www.googletagmanager.com; connect-src 'self' https://challenges.cloudflare.com https://*.google-analytics.com; frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";

function response(body, type, status = 200, additional = {}) {
  return new Response(body, { status, headers: {
    'Content-Type': type, 'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow, noarchive', 'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': policy, ...additional,
  } });
}

function gate(url, base, sitekey, error = false) {
  const isSpanish = base === spanish;
  const label = isSpanish ? 'Abrir propuesta' : 'Open proposal';
  const href = 'https://experienceecuador.com' + base;
  const safeKey = /^[\w-]+$/.test(sitekey) ? sitekey : '';
  return response(`<!doctype html><html lang="${isSpanish ? 'es' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>TerraBambú · ${isSpanish?'Propuesta privada':'Private proposal'}</title><meta property="og:title" content="TerraBambú · Propuesta web"><meta property="og:url" content="${href}"><meta property="og:image" content="https://experienceecuador.com${root}share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="628"><script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:linear-gradient(#183a2ab0,#183a2ab0),url('${root}share.jpg') center/cover;font:16px system-ui;color:#183a2a}main{width:min(100%,460px);padding:clamp(20px,5vw,42px);background:#f8f5ee}img{width:170px}h1{font:42px Georgia}label,input,button{display:block;width:100%}input,button{padding:12px;margin:10px 0 16px;font:inherit}button{background:#183a2a;color:white;border:0;cursor:pointer}a{color:inherit}</style></head><body><main><img src="https://terrabambu.com/wp-content/uploads/brizy/imgs/Logo-TB-transparente1-230x118x0x2x230x113x1745620218.png" alt="TerraBambú"><h1>${isSpanish?'Bienvenidos':'Welcome'}</h1><p>${isSpanish?'Ingresa la contraseña para revisar la propuesta privada.':'Enter the password to review the private proposal.'}</p>${error?'<p role="alert">No se pudo verificar el acceso. / Access could not be verified.</p>':''}<form method="post"><label for="password">${isSpanish?'Contraseña':'Password'}</label><input id="password" name="password" type="password" autocomplete="current-password" required><div class="cf-turnstile" data-sitekey="${safeKey}" data-size="flexible"></div><button>${label}</button></form><a href="${isSpanish?root:spanish}">${isSpanish?'English':'Español'}</a></main></body></html>`, 'text/html;charset=utf-8', error ? 401 : 200);
}

const bytes = value => Uint8Array.from(atob(value), character => character.charCodeAt(0));

async function sessionKey(raw) {
  const key = await crypto.subtle.importKey('raw', raw, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({
    name: 'HKDF', hash: 'SHA-256', salt: encoder.encode('experienceecuador.com'),
    info: encoder.encode('terrabambu review session'),
  }, key, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']);
}

async function verifiedChallenge(token, secret, request) {
  if (!token) return false;
  const body = new FormData();
  body.set('secret', secret);
  body.set('response', token);
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.set('remoteip', ip);
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  if (!result.ok) return false;
  const check = await result.json();
  return check.success === true && check.hostname === new URL(request.url).hostname;
}

export async function reviewTerrabambu({ request, env }, url) {
  const base = url.pathname.startsWith('/es/') ? spanish : root;
  if (url.pathname === base.slice(0, -1)) {
    return Response.redirect(url.origin + base + url.search, 308);
  }
  const path = url.pathname.slice(base.length).replace(/\/$/, '');
  if (base === root && (path === 'share.jpg' || /^media\/partners\/(?:experience-ecuador|mindo-bird-watching)\.png$/.test(path))) {
    return env.ASSETS.fetch(request);
  }
  const { TERRABAMBU_CONTENT_KEY, TERRABAMBU_REVIEW_PASSWORD, TURNSTILE_SITE_KEY } = env;
  const challengeSecret = env.TURNSTILE_SECRET || env.TURNSTILE_SECRET_KEY;
  if (!TERRABAMBU_CONTENT_KEY || !TERRABAMBU_REVIEW_PASSWORD || !TURNSTILE_SITE_KEY || !challengeSecret) {
    return response('Review access is being configured.', 'text/plain', 503);
  }
  try {
    const raw = bytes(TERRABAMBU_CONTENT_KEY.trim());
    const key = await sessionKey(raw);
    const now = Math.floor(Date.now() / 1000);
    const stored = request.headers.get('Cookie')?.split(/;\s*/).find(part => part.startsWith(cookie + '='))?.slice(cookie.length + 1) || '';
    const [expiry, signature] = stored.split('.');
    const authenticated = /^\d+$/.test(expiry) && Number(expiry) > now &&
      /^[A-Za-z0-9+/=]+$/.test(signature || '') &&
      await crypto.subtle.verify('HMAC', key, bytes(signature), encoder.encode(expiry));
    const isPage = /^(?:|roadmap|concept|phase-1-agreement)$/.test(path);
    if (request.method === 'POST' && isPage) {
      const form = await request.formData();
      const supplied = await crypto.subtle.sign('HMAC', key, encoder.encode(TERRABAMBU_REVIEW_PASSWORD));
      const matches = await crypto.subtle.verify('HMAC', key, supplied, encoder.encode(String(form.get('password') || '')));
      const verified = await verifiedChallenge(form.get('cf-turnstile-response'), challengeSecret, request);
      if (!matches || !verified) return gate(url, base, TURNSTILE_SITE_KEY, true);
      const expires = String(now + lifetime);
      const signed = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(expires)));
      return response(null, 'text/plain', 303, {
        Location: url.pathname + url.search,
        'Set-Cookie': `${cookie}=${expires}.${btoa(String.fromCharCode(...signed))}; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age=${lifetime}`,
      });
    }
    if (!authenticated) return isPage ? gate(url, base, TURNSTILE_SITE_KEY) : response('Not found', 'text/plain', 404);
    if (path === 'config' && request.method === 'GET') return response(JSON.stringify({turnstileSiteKey: TURNSTILE_SITE_KEY}), 'application/json');
    if (path === 'demo-inquiry' && request.method === 'POST') {
      const form = await request.formData();
      const verified = await verifiedChallenge(form.get('cf-turnstile-response'), challengeSecret, request);
      const complete = ['name', 'email', 'interest', 'message'].every(field => String(form.get(field) || '').trim());
      return response(JSON.stringify({ok: verified && complete, demo: true}), 'application/json', verified && complete ? 200 : 400);
    }
    const isMedia = /^media\/(?:styles|roadmap|agreement|app)\.(?:css|js)$/.test(path);
    if (!['GET', 'HEAD'].includes(request.method) || (!isPage && !isMedia)) return response('Not found', 'text/plain', 404);
    const asset = await env.ASSETS.fetch(new URL(root + 'presentation.sealed', url.origin));
    if (!asset.ok) throw new Error('Missing sealed proposal');
    const encrypted = new Uint8Array(await asset.arrayBuffer());
    const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:encrypted.slice(0,12)}, aes, encrypted.slice(12));
    const pages = JSON.parse(decoder.decode(plain));
    const content = pages[isPage ? (base === spanish ? 'es:' : 'en:') + (path || 'roadmap') : path];
    if (!content) return response('Not found', 'text/plain', 404);
    const type = isPage ? 'text/html' : path.endsWith('.js') ? 'text/javascript' : 'text/css';
    return response(request.method === 'HEAD' ? null : content, type + ';charset=utf-8');
  } catch {
    return response('Review temporarily unavailable.', 'text/plain', 503);
  }
}
