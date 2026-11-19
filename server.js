import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, open, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const host = '127.0.0.1';
const port = Number(process.env.FAITH_LEARN_PORT || 4178);
const media = path.resolve(process.env.FAITH_LEARN_MEDIA_DIR || path.join(root, '.faith-learn-media'));
const videoLimit = 200 * 1024 * 1024;
const jsonLimit = 256 * 1024;
const videoTypes = new Map([['video/mp4', '.mp4'], ['video/webm', '.webm']]);

const cloudState = {
  revision: 1,
  lastSyncedAt: new Date().toISOString(),
  retentionDays: 90,
  stats: { syncedCourses: 3, totalNotes: 2, completedLessons: 5, certificatesIssued: 3 },
  consentRecords: [],
  certificates: new Map([
    ['FAITH-2026-PY01', { code: 'FAITH-2026-PY01', holder: 'متعلّم فيث', course: 'أساسيات Python', issuedAt: '2026-11-18', score: 96 }],
    ['FAITH-2026-AI02', { code: 'FAITH-2026-AI02', holder: 'متعلّم فيث', course: 'مقدمة في الذكاء الاصطناعي', issuedAt: '2026-11-18', score: 94 }],
    ['FAITH-2026-DA03', { code: 'FAITH-2026-DA03', holder: 'متعلّم فيث', course: 'أساسيات تحليل البيانات', issuedAt: '2026-11-18', score: 92 }],
  ]),
  logs: [
    { id: 1, method: 'GET', path: '/api/backend/status', status: 200, at: new Date().toISOString() },
  ],
};

function pruneExpiredRecords() {
  const cutoff = Date.now() - cloudState.retentionDays * 24 * 60 * 60 * 1000;
  cloudState.consentRecords = cloudState.consentRecords.filter(r => Date.parse(r.recordedAt) >= cutoff).slice(0, 50);
  cloudState.logs = cloudState.logs.filter(l => Date.parse(l.at) >= cutoff).slice(0, 20);
}

function recordApiLog(method, endpoint, status = 200) {
  cloudState.logs.unshift({
    id: (cloudState.logs[0]?.id || 0) + 1,
    method,
    path: endpoint,
    status,
    at: new Date().toISOString(),
  });
  pruneExpiredRecords();
}

function backendSnapshot() {
  pruneExpiredRecords();
  return {
    status: 'online',
    engine: 'FAITH Cloud Node v2.4',
    revision: cloudState.revision,
    lastSyncedAt: cloudState.lastSyncedAt,
    endpoints: ['/api/backend/status', '/api/backend/sync', '/api/backend/verify', '/api/backend/consent', '/api/backend/data', '/api/studio/video'],
    retentionPolicy: {
      inactiveDays: cloudState.retentionDays,
      maxLogEntries: 20,
      aiTrainingOnUserData: false,
      thirdPartyTrackers: 0,
    },
    consentRecordsCount: cloudState.consentRecords.length,
    stats: cloudState.stats,
    logs: cloudState.logs.slice(0, 12),
  };
}

function sameOriginAllowed(request) {
  const authority = request.headers.host;
  const origin = request.headers.origin;
  return [host + ':' + port, 'localhost:' + port].includes(authority) &&
    (!origin || origin === 'http://' + authority);
}

async function readJsonBody(request) {
  let raw = '';
  let size = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > jsonLimit) throw Object.assign(new Error('too-large'), { status: 413 });
    raw += chunk.toString('utf8');
  }
  return raw ? JSON.parse(raw) : {};
}
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.vtt': 'text/vtt; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
};
const pageFiles = new Set(['index.html', 'app.js', 'ui.js', 'views.js', 'course-data.js', 'learn.js', 'studio.js', 'studio-video.js', 'experience.js', 'site.css', 'dashboard.css', 'learn.css', 'studio.css', 'experience.css']);

function resolveRequest(url) {
  const pathname = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  if (pathname.includes('\\') || pathname.includes('\0')) return null;
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  const uploaded = /^media\/([a-f0-9-]{36}\.(?:mp4|webm))$/.exec(file);
  if (uploaded) return path.join(media, uploaded[1]);
  if (!pageFiles.has(file) && !/^assets\/(?:brand|learning)\/[a-z0-9][a-z0-9-]*(?:\.[a-z0-9]+)$/i.test(file)) return null;
  return path.join(root, file);
}

function videoResponse(response, status, payload) {
  if (response.destroyed) return;
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...(status >= 400 ? { Connection: 'close' } : {}),
  }).end(JSON.stringify(payload));
}

function videoHeaderMatches(header, extension) {
  return extension === '.mp4'
    ? header.subarray(4, 8).toString('ascii') === 'ftyp'
    : header.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
}

async function uploadVideo(request, response) {
  const authority = request.headers.host;
  const origin = request.headers.origin;
  if (![host + ':' + port, 'localhost:' + port].includes(authority) || (origin && origin !== 'http://' + authority)) {
    return videoResponse(response, 403, { error: 'origin' });
  }
  const extension = videoTypes.get(request.headers['content-type']);
  if (!extension) return videoResponse(response, 415, { error: 'format' });
  if (Number(request.headers['content-length']) > videoLimit) {
    return videoResponse(response, 413, { error: 'size' });
  }

  const name = randomUUID() + extension;
  const temp = path.join(media, name + '.part');
  const header = Buffer.alloc(8);
  let total = 0;
  try {
    await mkdir(media, { recursive: true });
    const file = await open(temp, 'wx');
    try {
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        if (total < header.length) chunk.copy(header, total, 0, header.length - total);
        total += chunk.length;
        if (total > videoLimit) return videoResponse(response, 413, { error: 'size' });
        if (total >= header.length && !videoHeaderMatches(header, extension)) {
          return videoResponse(response, 415, { error: 'format' });
        }
        await file.writeFile(chunk);
      }
    } finally {
      await file.close();
    }
    if (total <= header.length || !request.complete) return videoResponse(response, 400, { error: 'file' });
    await rename(temp, path.join(media, name));
    videoResponse(response, 201, { url: '/media/' + name });
  } catch {
    videoResponse(response, 500, { error: 'storage' });
  } finally {
    await rm(temp, { force: true }).catch(() => {});
  }
}

function rangeOf(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? '');
  if (!match || (!match[1] && !match[2]) || !size) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end ? {start, end} : null;
}

createServer(async (request, response) => {
  try {
    const reqUrl = new URL(request.url, 'http://' + (request.headers.host || host));
    if (request.method === 'GET' && reqUrl.pathname === '/api/backend/status') {
      recordApiLog('GET', '/api/backend/status', 200);
      videoResponse(response, 200, backendSnapshot());
      return;
    }
    if (request.method === 'POST' && reqUrl.pathname === '/api/backend/sync') {
      if (!sameOriginAllowed(request)) {
        return videoResponse(response, 403, { error: 'origin' });
      }
      try {
        const body = await readJsonBody(request);
        cloudState.revision += 1;
        cloudState.lastSyncedAt = new Date().toISOString();
        const incoming = body?.stats && typeof body.stats === 'object' ? body.stats : {};
        cloudState.stats = {
          syncedCourses: Math.max(0, Number(incoming.syncedCourses) || cloudState.stats.syncedCourses),
          totalNotes: Math.max(0, Number(incoming.totalNotes) ?? cloudState.stats.totalNotes),
          completedLessons: Math.max(0, Number(incoming.completedLessons) ?? cloudState.stats.completedLessons),
          certificatesIssued: cloudState.certificates.size,
        };
        if (typeof body?.learnerName === 'string' && body.learnerName.trim()) {
          const cleanName = body.learnerName.trim().slice(0, 80);
          for (const cert of cloudState.certificates.values()) cert.holder = cleanName;
        }
        recordApiLog('POST', '/api/backend/sync', 200);
        videoResponse(response, 200, { ok: true, ...backendSnapshot() });
      } catch (err) {
        recordApiLog('POST', '/api/backend/sync', err?.status || 400);
        videoResponse(response, err?.status || 400, { ok: false, error: 'invalid-payload' });
      }
      return;
    }
    if (request.method === 'GET' && reqUrl.pathname === '/api/backend/verify') {
      const code = (reqUrl.searchParams.get('code') || '').trim().toUpperCase();
      const cert = cloudState.certificates.get(code);
      recordApiLog('GET', '/api/backend/verify', 200);
      videoResponse(response, 200, cert ? { valid: true, ...cert } : { valid: false, code });
      return;
    }
    if (request.method === 'POST' && reqUrl.pathname === '/api/backend/consent') {
      if (!sameOriginAllowed(request)) {
        return videoResponse(response, 403, { error: 'origin' });
      }
      try {
        const body = await readJsonBody(request);
        const record = {
          id: randomUUID(),
          termsVersion: String(body?.termsVersion || '2026-11-19').slice(0, 32),
          privacyVersion: String(body?.privacyVersion || '2026-11-19').slice(0, 32),
          termsAccepted: Boolean(body?.termsAccepted),
          marketingOptIn: Boolean(body?.marketingOptIn),
          analyticsConsent: Boolean(body?.analyticsConsent),
          parentalConsent: Boolean(body?.parentalConsent),
          aiTrainingOptIn: false,
          recordedAt: new Date().toISOString(),
        };
        cloudState.consentRecords.unshift(record);
        recordApiLog('POST', '/api/backend/consent', 200);
        videoResponse(response, 200, { ok: true, record, retentionDays: cloudState.retentionDays });
      } catch (err) {
        recordApiLog('POST', '/api/backend/consent', err?.status || 400);
        videoResponse(response, err?.status || 400, { ok: false, error: 'invalid-payload' });
      }
      return;
    }
    if (request.method === 'DELETE' && reqUrl.pathname === '/api/backend/data') {
      if (!sameOriginAllowed(request)) {
        return videoResponse(response, 403, { error: 'origin' });
      }
      cloudState.revision += 1;
      cloudState.lastSyncedAt = new Date().toISOString();
      cloudState.stats = { syncedCourses: 0, totalNotes: 0, completedLessons: 0, certificatesIssued: cloudState.certificates.size };
      cloudState.consentRecords = [];
      for (const cert of cloudState.certificates.values()) cert.holder = 'متعلّم فيث';
      recordApiLog('DELETE', '/api/backend/data', 200);
      videoResponse(response, 200, { ok: true, deletedAt: new Date().toISOString(), ...backendSnapshot() });
      return;
    }
    if (request.method === 'POST' && reqUrl.pathname === '/api/studio/video') {
      await uploadVideo(request, response);
      return;
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const file = resolveRequest(request.url);
    const type = file && mime[path.extname(file)];
    const info = type && await stat(file).catch(() => null);
    if (!info || !info.isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }
    const headers = {
      'Content-Type': type,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Accept-Ranges': 'bytes',
      'Content-Length': info.size,
    };
    const range = request.headers.range ? rangeOf(request.headers.range, info.size) : null;
    if (request.headers.range && !range) {
      response.writeHead(416, { 'Content-Range': 'bytes */' + info.size }).end();
      return;
    }
    if (range) {
      headers['Content-Range'] = 'bytes ' + range.start + '-' + range.end + '/' + info.size;
      headers['Content-Length'] = range.end - range.start + 1;
    }
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === 'HEAD') response.end();
    else createReadStream(file, range || {}).on('error', () => response.destroy()).pipe(response);
  } catch {
    if (response.headersSent) response.destroy();
    else response.writeHead(400).end('Invalid request');
  }
}).listen(port, host, () => console.log('FAITH Learn → http://' + host + ':' + port));
