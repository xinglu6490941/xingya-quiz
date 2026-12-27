/* 星芽闯关 · 路由与启动 */
(function () {
  'use strict';
  const XY = window.XY;
  const app = document.getElementById('app');
  const stack = [];
  XY.screens = XY.screens || {};
  XY.acts = XY.acts || {};

  XY.router = {
    cur: null,
    go: function (name, params, replace) {
      if (replace && stack.length) stack.pop();
      stack.push({ name: name, params: params || {} });
      this.render();
    },
    back: function () {
      if (stack.length > 1) { stack.pop(); this.render(); } else this.home();
    },
    home: function () {
      stack.length = 0;
      stack.push({ name: 'home', params: {} });
      this.render();
    },
    refresh: function () { this.render(); },
    render: function () {
      const c = stack[stack.length - 1];
      this.cur = c;
      if (XY.theme) XY.theme.apply(XY.store.state.profile.grade);
      const s = XY.screens[c.name];
      if (!s) { app.innerHTML = '<div class="card">页面不存在：' + c.name + '</div>'; return; }
      app.innerHTML = s.render(c.params) || '';
      try { window.scrollTo(0, 0); } catch (e) { /* 忽略 */ }
      if (s.after) s.after(c.params);
    }
  };

  document.addEventListener('click', function (e) {
    const t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t || t.disabled) return;
    const fn = XY.acts[t.getAttribute('data-act')];
    if (!fn) return;
    e.preventDefault();
    fn(t.dataset || {}, t, e);
  });

  document.addEventListener('keydown', function (e) {
    const c = XY.router.cur;
    if (!c || c.name !== 'battle') return;
    if (e.key >= '1' && e.key <= '9') XY.acts.answer({ i: String(+e.key - 1) });
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); XY.acts.next({}); }
  });

  /* 静态托管（GitHub Pages）没有 /api，元数据在前端内置，与 server/server.js 保持一致 */
  const STATIC_META = {
    provinces: ['北京', '天津', '河北', '山西', '内蒙古', '辽宁', '吉林', '黑龙江', '上海', '江苏', '浙江',
      '安徽', '福建', '江西', '山东', '河南', '湖北', '湖南', '广东', '广西', '海南', '重庆', '四川', '贵州',
      '云南', '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆', '香港', '澳门', '台湾'],
    editions: [
      { key: 'renjiao', name: '人教版（数学 / 英语 PEP）＋ 统编版语文 ＋ 教科版科学', available: true },
      { key: 'minjiao', name: '闽教版', available: false },
      { key: 'beishi', name: '北师大版', available: false },
      { key: 'sujiao', name: '苏教版', available: false },
      { key: 'hujiao', name: '沪教版（英语）', available: false },
      { key: 'waiyan', name: '外研版（英语）', available: false },
      { key: 'xiangjiao', name: '湘教版', available: false },
      { key: 'qingdao', name: '青岛版', available: false },
      { key: 'xishi', name: '西师版', available: false }
    ]
  };

  function fatal(e) {
    const isNet = e && (e.name === 'TypeError' || e.status === undefined);
    app.innerHTML = '<div class="card"><h3>无法连接服务</h3><p>' + XY.esc(e && e.message ? e.message : '未知错误') + '</p>' +
      (isNet
        ? '<p class="hint">这个页面需要通过后端服务打开。请在项目目录运行：</p>' +
          '<pre class="code">node server/server.js</pre>' +
          '<p class="hint">然后浏览器访问 <b>http://127.0.0.1:3000</b></p>'
        : '') + '</div>';
  }

  /* 纯静态模式：进度只存浏览器 localStorage，不请求任何后端接口 */
  function bootStatic() {
    XY.STATIC = true;
    XY.meta = STATIC_META;
    XY.auth.user = { id: null, phone: '', province: '', edition: 'renjiao' };
    XY.store.setUser(null);
    return XY.engine.load();
  }

  XY.boot = function () {
    XY.api.get('/api/meta')
      .then(function (meta) {
        XY.meta = meta;
        return XY.api.get('/api/auth/me');
      })
      .then(function (r) { return XY.auth.enter(r.user); })
      .then(function () { return XY.engine.load(); })
      .then(function () { XY.router.home(); })
      .catch(function (e) {
        if (e && e.status === 401) { XY.router.go('auth', {}, true); return; }
        /* 静态托管没有 /api/meta（404）或不是完整后端（网络错误）：降级为本地存档 */
        if (!e || e.status === 404 || e.name === 'TypeError') {
          bootStatic().then(function () { XY.router.home(); }).catch(fatal);
          return;
        }
        fatal(e);
      });
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', XY.boot);
  else XY.boot();
})();
