/** Small HTTP toolkit: responses, JSON bodies, rate limiting, security headers and static files. */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { HttpError } from './util.mjs';

export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(self), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
};

export function send(res, status, body, extra = {}) {
  if (res.headersSent) return;
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS,
    ...extra,
  });
  res.end(status === 204 ? undefined : JSON.stringify(body));
}

export function sendError(res, err, log = console) {
  if (err instanceof HttpError) return send(res, err.status, { error: err.code, ...err.extra }, err.extra?.headers ?? {});
  log.error?.(err);
  return send(res, 500, { error: 'internal_error' });
}

/** Reads a JSON body (max 32 KB). Requires application/json. */
export function readJson(req, { limit = 32 * 1024 } = {}) {
  return new Promise((resolvePromise, reject) => {
    const type = String(req.headers['content-type'] ?? '');
    const length = Number(req.headers['content-length'] ?? 0);
    if (length === 0 && !req.headers['transfer-encoding']) return resolvePromise({});
    if (!type.startsWith('application/json')) return reject(new HttpError(415, 'unsupported_media_type'));
    if (length > limit) return reject(new HttpError(413, 'payload_too_large'));
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new HttpError(413, 'payload_too_large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        const parsed = text ? JSON.parse(text) : {};
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
        resolvePromise(parsed);
      } catch {
        reject(new HttpError(400, 'invalid_json'));
      }
    });
    req.on('error', reject);
  });
}

export function clientIp(req, trustProxy) {
  if (trustProxy) {
    const fwd = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return req.socket.remoteAddress ?? 'unknown';
}

/** Fixed-window rate limiter. */
export function limiter(max, windowMs, now = Date.now) {
  const hits = new Map();
  const timer = setInterval(() => {
    for (const [key, entry] of hits) if (now() >= entry.resetAt) hits.delete(key);
  }, Math.min(windowMs, 60_000));
  timer.unref();
  const current = (key) => {
    let entry = hits.get(key);
    if (!entry || now() >= entry.resetAt) {
      entry = { count: 0, resetAt: now() + windowMs };
      hits.set(key, entry);
    }
    return entry;
  };
  return {
    check(key) {
      const e = current(key);
      if (e.count >= max) {
        const retry = Math.max(1, Math.ceil((e.resetAt - now()) / 1000));
        throw new HttpError(429, 'too_many_requests', { retryAfter: retry, headers: { 'Retry-After': String(retry) } });
      }
    },
    hit(key) {
      current(key).count++;
    },
    take(key) {
      this.check(key);
      this.hit(key);
    },
    reset(key) {
      hits.delete(key);
    },
  };
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

export function serveStatic(req, res, pathname, staticDir) {
  if (!existsSync(join(staticDir, 'index.html'))) return false;
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  let file = resolve(staticDir, `.${decoded}`);
  if (file !== staticDir && !file.startsWith(staticDir + sep)) return false; // path traversal
  const isFile = (f) => existsSync(f) && statSync(f).isFile();
  if (!isFile(file)) {
    if (extname(decoded)) return false; // missing asset -> 404
    file = join(staticDir, 'index.html'); // app routes (/, /staff, /admin) -> SPA
  }
  const type = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream';
  const immutable = file.startsWith(join(staticDir, 'assets') + sep);
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': statSync(file).size,
    'Cache-Control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    ...SECURITY_HEADERS,
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).pipe(res);
  return true;
}
