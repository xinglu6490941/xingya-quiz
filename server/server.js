'use strict';
/* 星芽闯关 · 后端服务（零第三方依赖：node:http + node:sqlite + node:crypto）
   启动：node server/server.js
   环境变量见 README 段落，缺省值适合本机开发。 */

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

/* ---------------- 配置 ---------------- */
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'xingya.db');
const SESSION_TTL_MS = Number(process.env.SESSION_TTL_HOURS || 168) * 3600 * 1000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const COOKIE_NAME = 'xy_sid';
const MAX_AUTH_BODY = 4 * 1024;
const MAX_SAVE_BODY = 2 * 1024 * 1024;
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 };
const KEYLEN = 64;

const PROVINCES = ['北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江', '上海', '江苏', '浙江',
  '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州',
  '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆', '香港', '澳门', '台湾'];

/* 教育版本：available=false 表示题库尚未整理，前端会提示并允许临时使用人教版内容 */
const EDITIONS = [
  { key: 'renjiao', name: '人教版（数学 / 英语 PEP）＋ 统编版语文 ＋ 教科版科学', available: true },
  { key: 'minjiao', name: '闽教版', available: false },
  { key: 'beishi', name: '北师大版', available: false },
  { key: 'sujiao', name: '苏教版', available: false },
  { key: 'hujiao', name: '沪教版', available: false },
  { key: 'waiyan', name: '外研版（英语）', available: false },
  { key: 'xiangjiao', name: '湘教版', available: false },
  { key: 'qingdao', name: '青岛版', available: false },
  { key: 'xishi', name: '西师版', available: false }
];
const EDITION_KEYS = EDITIONS.map(e => e.key);

/* ---------------- 数据库 ---------------- */
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA busy_timeout = 5000;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    phone         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    salt          TEXT    NOT NULL,
    province      TEXT    NOT NULL,
    edition       TEXT    NOT NULL,
    grade         INTEGER NOT NULL DEFAULT 1,
    created_at    INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT    PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

  CREATE TABLE IF NOT EXISTS saves (
    user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    rev        INTEGER NOT NULL DEFAULT 0,
    data       TEXT    NOT NULL,
    updated_at INTEGER NOT NULL
  );
`);

/* 旧库迁移：补 grade 列。必须放在 prepare 之前，否则旧库会在预编译时报错 */
const userCols = db.prepare('PRAGMA table_info(users)').all().map(function (r) { return r.name; });
if (userCols.indexOf('grade') < 0) {
  db.exec('ALTER TABLE users ADD COLUMN grade INTEGER NOT NULL DEFAULT 1');
  console.log('已迁移：users 表新增 grade 列');
}

const q = {
  insertUser: db.prepare('INSERT INTO users (phone, password_hash, salt, province, edition, grade, created_at) VALUES (?,?,?,?,?,?,?)'),
  findUserByPhone: db.prepare('SELECT id, phone, password_hash, salt, province, edition, grade, created_at FROM users WHERE phone = ?'),
  findUserById: db.prepare('SELECT id, phone, province, edition, grade, created_at FROM users WHERE id = ?'),
  insertSession: db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?,?,?,?)'),
  findSession: db.prepare('SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = ?'),
  deleteSession: db.prepare('DELETE FROM sessions WHERE token_hash = ?'),
  purgeSessions: db.prepare('DELETE FROM sessions WHERE expires_at < ?'),
  getSave: db.prepare('SELECT rev, data, updated_at FROM saves WHERE user_id = ?'),
  upsertSave: db.prepare(`INSERT INTO saves (user_id, rev, data, updated_at) VALUES (?,?,?,?)
                          ON CONFLICT(user_id) DO UPDATE SET rev = excluded.rev, data = excluded.data, updated_at = excluded.updated_at`),
  updateProfile: db.prepare('UPDATE users SET province = ?, edition = ?, grade = ? WHERE id = ?')
};

/* ---------------- 工具 ---------------- */
function log(...a) { if (!IS_PROD) console.log(new Date().toISOString(), ...a); }
function logErr(...a) { console.error(new Date().toISOString(), ...a); }

function send(res, status, obj, headers) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer'
  }, headers || {}));
  res.end(body);
}
function fail(res, status, code, message) { send(res, status, { error: { code: code, message: message } }); }

function readJson(req, maxBytes) {
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on('data', function (c) {
      size += c.length;
      if (size > maxBytes) { reject(Object.assign(new Error('请求体过大'), { status: 413, code: 'BODY_TOO_LARGE' })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', function () {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(Object.assign(new Error('请求体不是合法 JSON'), { status: 400, code: 'BAD_JSON' })); }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const out = {};
  const raw = req.headers.cookie;
  if (!raw) return out;
  raw.split(';').forEach(function (p) {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}
function setCookie(res, token, maxAgeSec) {
  const parts = [COOKIE_NAME + '=' + token, 'HttpOnly', 'SameSite=Lax', 'Path=/', 'Max-Age=' + maxAgeSec];
  if (IS_PROD) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}
function clearCookie(res) {
  res.setHeader('Set-Cookie', COOKIE_NAME + '=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, Buffer.from(salt, 'hex'), KEYLEN, SCRYPT).toString('hex');
}
function verifyPassword(password, salt, expectedHex) {
  const got = Buffer.from(hashPassword(password, salt), 'hex');
  const exp = Buffer.from(expectedHex, 'hex');
  return got.length === exp.length && crypto.timingSafeEqual(got, exp);
}
function sha256(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
function maskPhone(p) { return p.slice(0, 3) + '****' + p.slice(7); }

/* 登录限流：同一 IP+手机号 15 分钟内失败 5 次即锁定 */
const attempts = new Map();
function rateKey(ip, phone) { return ip + '|' + phone; }
function checkRate(ip, phone) {
  const k = rateKey(ip, phone), now = Date.now(), rec = attempts.get(k);
  if (rec && rec.until > now) return false;
  return true;
}
function noteFail(ip, phone) {
  const k = rateKey(ip, phone), now = Date.now();
  const rec = attempts.get(k) || { count: 0, until: 0 };
  rec.count += 1;
  if (rec.count >= 5) { rec.until = now + 15 * 60 * 1000; rec.count = 0; }
  attempts.set(k, rec);
}
function clearRate(ip, phone) { attempts.delete(rateKey(ip, phone)); }
setInterval(function () {
  const now = Date.now();
  attempts.forEach(function (v, k) { if (v.until && v.until < now) attempts.delete(k); });
  try { q.purgeSessions.run(now); } catch (e) { logErr('清理会话失败', e.message); }
}, 10 * 60 * 1000).unref();

function clientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true;              // 同源请求没有 Origin 头
  if (ALLOWED_ORIGINS.length && ALLOWED_ORIGINS.indexOf(origin) >= 0) return true;
  let u;
  try { u = new URL(origin); } catch (e) { return false; }
  /* 反向代理（GitHub Codespaces、沙箱等）会改写 Host：同时比对 X-Forwarded-Host */
  const hosts = [req.headers.host, req.headers['x-forwarded-host']]
    .filter(Boolean)
    .map(function (h) { return String(h).split(',')[0].trim(); });
  if (hosts.indexOf(u.host) >= 0) return true;
  /* Codespaces 端口转发域名：<codespace>-<port>.app.github.dev */
  if (/\.app\.github\.dev$/.test(u.hostname)) return true;
  return false;
}

function currentUser(req) {
  const token = parseCookies(req)[COOKIE_NAME];
  if (!token || token.length < 32) return null;
  const th = sha256(token);
  const row = q.findSession.get(th);
  if (!row) return null;
  if (row.expires_at < Date.now()) { q.deleteSession.run(th); return null; }
  const u = q.findUserById.get(row.user_id);
  return u ? { id: u.id, phone: u.phone, province: u.province, edition: u.edition, tokenHash: th } : null;
}

function newSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  q.insertSession.run(sha256(token), userId, now, now + SESSION_TTL_MS);
  setCookie(res, token, Math.floor(SESSION_TTL_MS / 1000));
}

/* ---------------- 业务接口 ---------------- */
const VALID_PHONE = /^1[3-9]\d{9}$/;

function validPassword(pw) {
  return typeof pw === 'string' && pw.length >= 8 && pw.length <= 72 && /[A-Za-z]/.test(pw) && /\d/.test(pw);
}

async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;

  if (method === 'GET' && p === '/api/meta') {
    return send(res, 200, { provinces: PROVINCES, editions: EDITIONS });
  }

  if (p === '/api/auth/register' && method === 'POST') {
    const body = await readJson(req, MAX_AUTH_BODY);
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const province = String(body.province || '').trim();
    const edition = String(body.edition || '').trim();
    const grade = Number(body.grade);
    if (!VALID_PHONE.test(phone)) return fail(res, 400, 'BAD_PHONE', '请填写 11 位中国大陆手机号');
    if (!validPassword(password)) return fail(res, 400, 'WEAK_PASSWORD', '密码需 8–72 位，且同时包含字母和数字');
    if (PROVINCES.indexOf(province) < 0) return fail(res, 400, 'BAD_PROVINCE', '请选择省份');
    if (EDITION_KEYS.indexOf(edition) < 0) return fail(res, 400, 'BAD_EDITION', '请选择教育版本');
    if (!Number.isInteger(grade) || grade < 1 || grade > 12) return fail(res, 400, 'BAD_GRADE', '请选择孩子的年级（1–12 年级）');
    if (q.findUserByPhone.get(phone)) return fail(res, 409, 'PHONE_TAKEN', '这个手机号已经注册过，请直接登录');

    const salt = crypto.randomBytes(16).toString('hex');
    const info = q.insertUser.run(phone, hashPassword(password, salt), salt, province, edition, grade, Date.now());
    newSession(res, Number(info.lastInsertRowid));
    log('register', maskPhone(phone), province, edition, grade);
    return send(res, 201, { user: { id: Number(info.lastInsertRowid), phone: maskPhone(phone), province: province, edition: edition, grade: grade } });
  }

  if (p === '/api/auth/login' && method === 'POST') {
    const body = await readJson(req, MAX_AUTH_BODY);
    const phone = String(body.phone || '').trim();
    const password = String(body.password || '');
    const ip = clientIp(req);
    if (!VALID_PHONE.test(phone) || !password) return fail(res, 400, 'BAD_INPUT', '请填写手机号和密码');
    if (!checkRate(ip, phone)) return fail(res, 429, 'TOO_MANY_ATTEMPTS', '尝试次数过多，请 15 分钟后再试');
    const u = q.findUserByPhone.get(phone);
    if (!u || !verifyPassword(password, u.salt, u.password_hash)) {
      noteFail(ip, phone);
      return fail(res, 401, 'BAD_CREDENTIALS', '手机号或密码不正确');
    }
    clearRate(ip, phone);
    newSession(res, u.id);
    log('login', maskPhone(phone));
    return send(res, 200, { user: { id: u.id, phone: maskPhone(u.phone), province: u.province, edition: u.edition, grade: u.grade } });
  }

  if (p === '/api/auth/logout' && method === 'POST') {
    const u = currentUser(req);
    if (u) q.deleteSession.run(u.tokenHash);
    clearCookie(res);
    return send(res, 200, { ok: true });
  }

  if (p === '/api/auth/me' && method === 'GET') {
    const u = currentUser(req);
    if (!u) return fail(res, 401, 'UNAUTHORIZED', '未登录');
    return send(res, 200, { user: { id: u.id, phone: maskPhone(u.phone), province: u.province, edition: u.edition, grade: u.grade } });
  }

  if (p === '/api/auth/profile' && method === 'PUT') {
    const u = currentUser(req);
    if (!u) return fail(res, 401, 'UNAUTHORIZED', '未登录');
    const body = await readJson(req, MAX_AUTH_BODY);
    const province = String(body.province || u.province).trim();
    const edition = String(body.edition || u.edition).trim();
    const grade = body.grade == null ? u.grade : Number(body.grade);
    if (PROVINCES.indexOf(province) < 0) return fail(res, 400, 'BAD_PROVINCE', '省份不合法');
    if (EDITION_KEYS.indexOf(edition) < 0) return fail(res, 400, 'BAD_EDITION', '教育版本不合法');
    if (!Number.isInteger(grade) || grade < 1 || grade > 12) return fail(res, 400, 'BAD_GRADE', '年级需为 1–12');
    q.updateProfile.run(province, edition, grade, u.id);
    return send(res, 200, { user: { id: u.id, phone: maskPhone(u.phone), province: province, edition: edition, grade: grade } });
  }

  if (p === '/api/save' && method === 'GET') {
    const u = currentUser(req);
    if (!u) return fail(res, 401, 'UNAUTHORIZED', '未登录');
    const row = q.getSave.get(u.id);
    if (!row) return send(res, 200, { rev: 0, data: null });
    return send(res, 200, { rev: row.rev, data: JSON.parse(row.data) });
  }

  if (p === '/api/save' && method === 'PUT') {
    const u = currentUser(req);
    if (!u) return fail(res, 401, 'UNAUTHORIZED', '未登录');
    const body = await readJson(req, MAX_SAVE_BODY);
    if (!body || typeof body.data !== 'object' || body.data === null) return fail(res, 400, 'BAD_SAVE', '缺少存档数据');
    const rev = Number(body.rev || 0);
    const cur = q.getSave.get(u.id);
    const curRev = cur ? cur.rev : 0;
    if (rev !== curRev) {
      return send(res, 409, { error: { code: 'REV_CONFLICT', message: '存档已在别处更新' }, rev: curRev, data: cur ? JSON.parse(cur.data) : null });
    }
    const data = body.data;
    if (!data.v || typeof data.profile !== 'object') return fail(res, 400, 'BAD_SAVE', '存档结构不正确');
    const nextRev = curRev + 1;
    q.upsertSave.run(u.id, nextRev, JSON.stringify(data), Date.now());
    return send(res, 200, { rev: nextRev });
  }

  return fail(res, 404, 'NOT_FOUND', '接口不存在');
}

/* ---------------- 静态资源 ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8'
};
const DENY_PREFIX = ['/server', '/tools', '/.'];
const STATIC_OK = ['/index.html', '/manifest.json', '/sw.js', '/css/', '/js/', '/data/', '/assets/'];

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(res, 405, 'METHOD_NOT_ALLOWED', '只支持 GET/HEAD');
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  const filePath = path.resolve(ROOT, '.' + rel);
  if (filePath !== ROOT && !filePath.startsWith(ROOT + path.sep)) return fail(res, 403, 'FORBIDDEN', '非法路径');
  if (DENY_PREFIX.some(function (d) { return rel === d || rel.indexOf(d + '/') === 0 || (d === '/.' && path.basename(rel).startsWith('.')); })) {
    return fail(res, 403, 'FORBIDDEN', '禁止访问');
  }
  if (!STATIC_OK.some(function (d) { return rel === d || rel.indexOf(d) === 0; })) return fail(res, 404, 'NOT_FOUND', '文件不存在');
  fs.stat(filePath, function (err, st) {
    if (err || !st.isFile()) return fail(res, 404, 'NOT_FOUND', '文件不存在');
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': st.size,
      'Cache-Control': rel.indexOf('/data/') === 0 ? 'public, max-age=300' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'"
    });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(filePath).pipe(res);
  });
}

/* ---------------- 服务器 ---------------- */
const server = http.createServer(function (req, res) {
  let url;
  try { url = new URL(req.url, 'http://localhost'); } catch (e) { return fail(res, 400, 'BAD_URL', 'URL 不合法'); }

  if (url.pathname.indexOf('/api/') === 0) {
    if (req.method !== 'GET' && !originAllowed(req)) return fail(res, 403, 'BAD_ORIGIN', '来源不被允许');
    handleApi(req, res, url).catch(function (e) {
      if (e && e.status) return fail(res, e.status, e.code || 'ERROR', e.message);
      logErr('接口异常', req.method, url.pathname, e && e.stack ? e.stack : e);
      return fail(res, 500, 'INTERNAL', '服务器内部错误');
    });
    return;
  }
  serveStatic(req, res, url);
});

server.listen(PORT, HOST, function () {
  console.log('星路服务已启动：http://' + (HOST === '0.0.0.0' ? '127.0.0.1' : HOST) + ':' + PORT);
  console.log('数据库：' + DB_PATH + '（' + (IS_PROD ? '生产' : '开发') + '模式）');
});

function shutdown(sig) {
  console.log('\n收到 ' + sig + '，正在关闭…');
  server.close(function () {
    try { db.close(); } catch (e) { logErr('关闭数据库失败', e.message); }
    process.exit(0);
  });
  setTimeout(function () { process.exit(1); }, 5000).unref();
}
process.on('SIGINT', function () { shutdown('SIGINT'); });
process.on('SIGTERM', function () { shutdown('SIGTERM'); });
