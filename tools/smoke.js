/* 端到端冒烟测试：启动后端后运行
   用法：node server/server.js &   然后   node tools/smoke.js
   可用环境变量 API_BASE 指定后端地址，默认 http://127.0.0.1:3000 */
const path = require('path');
const base = path.join(__dirname, '..');
const API_BASE = process.env.API_BASE || 'http://127.0.0.1:3000';

function el() {
  return {
    innerHTML: '', className: '', textContent: '', value: '', style: {},
    addEventListener() {}, select() {}, appendChild() {}, querySelector() { return el(); }
  };
}
const nodes = {};
const docAttrs = {};
global.window = global;
global.document = {
  readyState: 'complete',
  documentElement: {
    setAttribute(k, v) { docAttrs[k] = v; },
    getAttribute(k) { return docAttrs[k]; },
    style: { setProperty() {} }
  },
  body: { style: {} },
  getElementById: id => nodes[id] || (nodes[id] = el()),
  createElement: () => el(),
  addEventListener() {},
  head: { appendChild() {} }
};
global.navigator = { userAgent: 'node' };
global.scrollTo = () => {};
const ls = { s: {}, getItem(k) { return this.s[k] || null; }, setItem(k, v) { this.s[k] = String(v); }, removeItem(k) { delete this.s[k]; } };
global.localStorage = ls;
global.window.localStorage = ls;

/* 极简 Cookie 罐：Node 的 fetch 不会自动带 Cookie */
const origFetch = global.fetch;
let cookie = '';
global.fetch = function (u, o) {
  o = o || {};
  o.headers = Object.assign({}, o.headers || {});
  if (cookie) o.headers.cookie = cookie;
  return origFetch(String(u).indexOf('http') === 0 ? u : API_BASE + u, o).then(function (res) {
    const sc = res.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    return res;
  });
};

require(path.join(base, 'js/util.js'));
const XY = global.XY;
XY.loadScript = function (src) { require(path.join(base, src)); return Promise.resolve(); };
['js/sound.js', 'js/store.js', 'js/math-gen.js', 'js/art.js', 'js/engine.js', 'js/mascots.js', 'js/theme.js', 'js/api.js',
  'js/ui-main.js', 'js/ui-battle.js', 'js/ui-extra.js', 'js/auth.js', 'js/main.js']
  .forEach(f => require(path.join(base, f)));

const app = document.getElementById('app');
let fail = 0;
function ok(cond, msg) {
  if (cond) console.log('✓ ' + msg);
  else { fail++; console.log('✗ ' + msg); }
}
const wait = ms => new Promise(r => setTimeout(r, ms || 40));
const phone = '13' + String(Math.floor(Math.random() * 1e9)).padStart(9, '0');

async function apiCall(method, p, body) {
  const r = await origFetch(API_BASE + p, {
    method: method,
    headers: Object.assign({ 'Content-Type': 'application/json' }, cookie ? { cookie: cookie } : {}),
    body: body ? JSON.stringify(body) : undefined
  });
  return { status: r.status, body: await r.json().catch(() => null) };
}

(async function () {
  await wait(400);
  ok(app.innerHTML.indexOf('手机号') >= 0 && app.innerHTML.indexOf('注册') >= 0, '未登录时停在注册/登录页');

  /* 注册 */
  nodes['au-phone'] = { value: phone };
  nodes['au-pwd'] = { value: 'abc12345' };
  nodes['au-grade'] = { value: '3' };
  nodes['au-prov'] = { value: '福建' };
  nodes['au-edi'] = { value: 'renjiao' };
  XY.acts['auth-tab']({ t: 'register' });
  nodes['au-phone'].value = phone;
  nodes['au-pwd'].value = 'abc12345';
  nodes['au-grade'].value = '3';
  nodes['au-prov'].value = '福建';
  nodes['au-edi'].value = 'renjiao';
  XY.acts['auth-submit']();
  await wait(500);
  ok(app.innerHTML.indexOf('今日任务') >= 0, '注册后进入首页');
  ok(XY.auth.user && XY.auth.user.province === '福建' && XY.auth.user.grade === 3, '账号信息已保存（省份=福建，年级=3）');
  ok(document.documentElement.getAttribute('data-theme') === 'g3', '按年级应用主题（g3 探险营）');
  ok(app.innerHTML.indexOf('mascot') >= 0 && app.innerHTML.indexOf('成长档案') >= 0, '首页显示年级吉祥物与成长档案');
  ok(app.innerHTML.indexOf('自由探索') >= 0 && app.innerHTML.indexOf('今日闯关') >= 0, '首页提供「自由探索」与「今日闯关」双入口');
  ok(app.innerHTML.indexOf('护盾') >= 0, '首页显示断签护盾');

  /* 弱密码 / 重复注册应被后端拒绝 */
  const weak = await apiCall('POST', '/api/auth/register', { phone: '13800000001', password: '12345678', grade: 3, province: '福建', edition: 'renjiao' });
  ok(weak.status === 400 && weak.body.error.code === 'WEAK_PASSWORD', '弱密码被拒绝');
  const noGrade = await apiCall('POST', '/api/auth/register', { phone: '13800000002', password: 'abc12345', province: '福建', edition: 'renjiao' });
  ok(noGrade.status === 400 && noGrade.body.error.code === 'BAD_GRADE', '缺年级被拒绝');
  const dup = await apiCall('POST', '/api/auth/register', { phone: phone, password: 'abc12345', grade: 3, province: '福建', edition: 'renjiao' });
  ok(dup.status === 409, '重复手机号被拒绝');
  const badPhone = await apiCall('POST', '/api/auth/register', { phone: '12345', password: 'abc12345', grade: 3, province: '福建', edition: 'renjiao' });
  ok(badPhone.status === 400 && badPhone.body.error.code === 'BAD_PHONE', '非法手机号被拒绝');
  const traversal = await origFetch(API_BASE + '/server/server.js');
  ok(traversal.status === 403 || traversal.status === 404, '服务端源码不可通过静态资源访问');

  /* 答题流程 */
  XY.store.state.settings.timer = false;
  XY.store.state.settings.sound = false;
  XY.router.go('map', { key: 'math', g: 1 });
  ok(app.innerHTML.indexOf('计算特训') >= 0, '章节地图渲染');

  XY.acts.play({ g: '1', key: 'math', ch: 'm1c1', li: '0' });
  await wait(120);
  ok(XY.router.cur.name === 'battle' && app.innerHTML.indexOf('q-opts') >= 0, '进入题库关卡');
  let guard = 0;
  while (XY.router.cur.name === 'battle' && guard++ < 80) { XY.acts.answer({ i: '0' }); XY.acts.next({}); await wait(5); }
  ok(XY.router.cur.name === 'result', '打完一关进入结算');

  XY.acts.play({ g: '3', key: 'math', ch: 'm3t', li: '0' });
  await wait(120);
  ok(XY.router.cur.name === 'battle', '进入计算特训关卡');
  guard = 0;
  while (XY.router.cur.name === 'battle' && guard++ < 80) { XY.acts.answer({ i: '1' }); XY.acts.next({}); await wait(5); }
  ok(XY.router.cur.name === 'result', '生成器关卡可结算');

  XY.router.go('wrong', {}, true);
  ok(app.innerHTML.indexOf('错题本') >= 0, '错题本渲染');
  ok(XY.engine.dueWrong().length > 0, '错题已自动收集');
  XY.acts['review-start']({ mode: 'due' });
  await wait(80);
  guard = 0;
  while (XY.router.cur.name === 'battle' && guard++ < 80) { XY.acts.answer({ i: '0' }); XY.acts.next({}); await wait(5); }
  ok(XY.router.cur.name === 'result', '错题复习可结算');

  XY.router.go('parent', {}, true);
  nodes.pin = { value: '1234' };
  XY.acts['pin-ok']();
  ok(app.innerHTML.indexOf('账号') >= 0, '家长中心显示账号信息');

  /* 切换年级后主题与吉祥物应随之变化 */
  XY.acts['set-grade']({ g: '6' });
  ok(document.documentElement.getAttribute('data-theme') === 'g6', '切换到 6 年级后主题变为 g6（未来舱）');
  XY.acts['set-grade']({ g: '1' });
  ok(document.documentElement.getAttribute('data-theme') === 'g1', '切换到 1 年级后主题变为 g1（萌萌屋）');

  /* 初中 / 高中 */
  XY.acts['set-grade']({ g: '8' });
  ok(document.documentElement.getAttribute('data-theme') === 'g8', '8 年级主题 g8（实验室）');
  const m8 = XY.engine.subject(8, 'math');
  ok(m8 && m8.chapters.length > 0, '八年级数学有章节（' + (m8 ? m8.chapters.length : 0) + ' 章）');
  XY.acts.play({ g: '8', key: 'math', ch: m8.chapters[0].id, li: '0' });
  await wait(200);
  ok(XY.router.cur.name === 'battle', '八年级题库可进入关卡');
  guard = 0;
  while (XY.router.cur.name === 'battle' && guard++ < 80) { XY.acts.answer({ i: '0' }); XY.acts.next({}); await wait(5); }
  ok(XY.router.cur.name === 'result', '八年级关卡可结算');
  const m12 = XY.engine.subject(12, 'math');
  ok(m12 && m12.chapters.length > 0, '高三数学有章节（' + (m12 ? m12.chapters.length : 0) + ' 章）');
  const s8 = XY.engine.subject(8, 'physics');
  ok(!s8 || s8.chapters.length > 0, '八年级物理' + (s8 ? '有章节' : '（题库待补）'));
  XY.acts['set-grade']({ g: '3' });

  /* 云端同步 */
  await wait(2600);
  const save = await apiCall('GET', '/api/save');
  ok(save.status === 200 && save.body.rev > 0 && save.body.data.stats.total > 0, '进度已同步到云端（rev=' + (save.body && save.body.rev) + '）');
  const before = save.body.data.stats.total;

  /* 退出再登录，存档应仍在 */
  XY.acts['logout-yes']();
  await wait(300);
  ok(app.innerHTML.indexOf('手机号') >= 0, '退出登录后回到登录页');
  const me = await apiCall('GET', '/api/auth/me');
  ok(me.status === 401, '登出后会话已失效');

  nodes['au-phone'] = { value: phone };
  nodes['au-pwd'] = { value: 'abc12345' };
  XY.acts['auth-tab']({ t: 'login' });
  nodes['au-phone'].value = phone;
  nodes['au-pwd'].value = 'abc12345';
  XY.acts['auth-submit']();
  await wait(600);
  ok(app.innerHTML.indexOf('今日任务') >= 0, '重新登录成功');
  ok(XY.store.state.stats.total === before, '重新登录后存档完整恢复（' + XY.store.state.stats.total + ' 题）');

  console.log(fail ? '\n✗ ' + fail + ' 项失败' : '\n✓ 冒烟测试全部通过');
  process.exit(fail ? 1 : 0);
})().catch(function (e) { console.error('测试异常', e); process.exit(1); });
