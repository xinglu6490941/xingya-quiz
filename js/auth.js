/* 星芽闯关 · 注册 / 登录 / 云端存档同步 */
(function () {
  'use strict';
  const XY = window.XY;
  const S = (XY.screens = XY.screens || {});
  const A = (XY.acts = XY.acts || {});
  let tab = 'login';
  let busy = false;

  /* ---------------- 云端同步 ---------------- */
  XY.sync = {
    timer: null,
    pushing: false,
    push: function () {
      /* 静态托管（GitHub Pages）没有云端接口，存档只写 localStorage */
      if (XY.STATIC) return;
      if (!XY.auth || !XY.auth.user) return;
      clearTimeout(XY.sync.timer);
      XY.sync.timer = setTimeout(function () {
        if (XY.sync.pushing) return;
        XY.sync.pushing = true;
        XY.api.put('/api/save', { rev: XY.auth.rev, data: XY.store.state })
          .then(function (r) { XY.auth.rev = r.rev; })
          .catch(function (e) {
            if (e.status === 409 && e.data) {
              /* 别处更新过：合并后重推 */
              XY.store.state = XY.sync.merge(XY.store.state, e.data.data || {});
              XY.auth.rev = e.data.rev || 0;
              XY.store.save();
              XY.sync.pushing = false;
              XY.sync.push();
              return;
            }
            if (e.status === 401) { XY.auth.user = null; XY.router.go('auth', {}, true); return; }
            if (window.console) console.warn('云端同步失败：' + e.message);
          })
          .then(function () { XY.sync.pushing = false; });
      }, 1500);
    },
    /* 两端存档合并：进度与错题取并集，其余以较新的一方为基底 */
    merge: function (a, b) {
      const base = (b.updatedAt || 0) > (a.updatedAt || 0) ? b : a;
      const other = base === a ? b : a;
      const out = JSON.parse(JSON.stringify(base));
      out.progress = out.progress || {};
      Object.keys(other.progress || {}).forEach(function (k) {
        const p = out.progress[k], o = other.progress[k];
        if (!p) out.progress[k] = o;
        else {
          out.progress[k] = {
            stars: Math.max(p.stars || 0, o.stars || 0),
            best: Math.max(p.best || 0, o.best || 0),
            done: !!(p.done || o.done),
            at: Math.max(p.at || 0, o.at || 0)
          };
        }
      });
      out.wrong = out.wrong || {};
      Object.keys(other.wrong || {}).forEach(function (k) {
        const w = out.wrong[k], o = other.wrong[k];
        if (!w) out.wrong[k] = o;
        else if ((o.wrong || 0) > (w.wrong || 0)) out.wrong[k] = o;
      });
      out.ach = Object.assign({}, other.ach || {}, out.ach || {});
      out.flags = Object.assign({}, other.flags || {}, out.flags || {});
      return out;
    }
  };

  /* ---------------- 登录态 ---------------- */
  XY.auth = {
    user: null,
    rev: 0,
    enter: function (user) {
      XY.auth.user = user;
      XY.store.setUser(user.id);
      if (user.grade && !XY.store.state.profile.gradeSet) {
        XY.store.state.profile.grade = user.grade;
        XY.store.state.profile.gradeSet = true;
        XY.store.save();
      }
      if (XY.STATIC) return Promise.resolve();
      return XY.api.get('/api/save').then(function (r) {
        XY.auth.rev = r.rev || 0;
        if (r.data) {
          XY.store.state = XY.sync.merge(XY.store.state, r.data);
          XY.store.save();
        } else {
          XY.sync.push();
        }
      }).catch(function (e) {
        if (e.status === 401) throw e;
        if (window.console) console.warn('拉取云端存档失败：' + e.message);
      });
    },
    leave: function () {
      if (XY.STATIC) { XY.toast('进度保存在此浏览器，无需退出登录'); return Promise.resolve(); }
      return XY.api.post('/api/auth/logout').catch(function () {}).then(function () {
        XY.auth.user = null;
        XY.auth.rev = 0;
        XY.store.setUser(null);
        XY.router.go('auth', {}, true);
      });
    }
  };

  /* ---------------- 界面 ---------------- */
  S.auth = {
    render: function () {
      const meta = XY.meta || { provinces: [], editions: [] };
      const prov = '<option value="">请选择省份</option>' + meta.provinces.map(function (p) {
        return '<option value="' + XY.esc(p) + '">' + XY.esc(p) + '</option>';
      }).join('');
      const edi = '<option value="">请选择教育版本</option>' + meta.editions.map(function (e) {
        return '<option value="' + XY.esc(e.key) + '">' + XY.esc(e.name) + (e.available ? '' : '（题库整理中）') + '</option>';
      }).join('');
      const isReg = tab === 'register';
      return '<div class="auth-wrap">' +
        '<div class="auth-logo"><img src="assets/icon.svg" width="104" height="104" alt="星路"></div>' +
        '<h2 class="auth-title">星路</h2>' +
        '<p class="auth-sub">小学到高中刷题乐园</p>' +
        '<p class="auth-slogan">想要飞天梦想，就要一字一字写出来</p>' +
        '<div class="card auth-card">' +
          '<div class="tabs">' +
            '<button class="' + (isReg ? '' : 'on') + '" data-act="auth-tab" data-t="login">登录</button>' +
            '<button class="' + (isReg ? 'on' : '') + '" data-act="auth-tab" data-t="register">注册</button>' +
          '</div>' +
          '<label class="field"><span>手机号</span>' +
            '<input id="au-phone" class="input" type="tel" inputmode="numeric" maxlength="11" placeholder="11 位手机号" autocomplete="username"></label>' +
          '<label class="field"><span>密码</span>' +
            '<input id="au-pwd" class="input" type="password" maxlength="72" placeholder="' + (isReg ? '至少 8 位，含字母和数字' : '请输入密码') + '" autocomplete="' + (isReg ? 'new-password' : 'current-password') + '"></label>' +
          (isReg
            ? '<label class="field"><span>孩子的年级</span><select id="au-grade" class="input">' +
                '<option value="">请选择年级</option>' +
                '<optgroup label="小学">' + [1, 2, 3, 4, 5, 6].map(function (g) { return '<option value="' + g + '">' + g + ' 年级</option>'; }).join('') + '</optgroup>' +
                '<optgroup label="初中">' + [7, 8, 9].map(function (g) { return '<option value="' + g + '">' + g + ' 年级</option>'; }).join('') + '</optgroup>' +
                '<optgroup label="高中">' + [10, 11, 12].map(function (g) { return '<option value="' + g + '">' + g + ' 年级</option>'; }).join('') + '</optgroup>' +
              '</select></label>' +
              '<label class="field"><span>省份</span><select id="au-prov" class="input">' + prov + '</select></label>' +
              '<label class="field"><span>教育版本</span><select id="au-edi" class="input">' + edi + '</select></label>' +
              '<p class="hint">不同年级会自动切换界面风格和伙伴形象。目前只有人教版/统编版题库已整理完成。</p>'
            : '') +
          '<button class="btn block" data-act="auth-submit"' + (busy ? ' disabled' : '') + '>' + (busy ? '请稍候…' : (isReg ? '注册并开始' : '登录')) + '</button>' +
          '<p class="hint auth-msg" id="au-msg"></p>' +
        '</div>' +
      '</div>';
    }
  };

  function msg(text, bad) {
    const el = document.getElementById('au-msg');
    if (!el) return;
    el.textContent = text;
    el.className = 'hint auth-msg' + (bad ? ' bad' : '');
  }

  A['auth-tab'] = function (d) {
    tab = d.t;
    XY.sound.play('click');
    XY.router.refresh();
  };

  A['auth-submit'] = function () {
    if (busy) return;
    const phone = (document.getElementById('au-phone').value || '').trim();
    const pwd = document.getElementById('au-pwd').value || '';
    let grade = '', prov = '', edi = '';
    if (!/^1[3-9]\d{9}$/.test(phone)) { msg('请填写 11 位手机号', true); return; }
    if (tab === 'register') {
      if (pwd.length < 8 || !/[A-Za-z]/.test(pwd) || !/\d/.test(pwd)) { msg('密码至少 8 位，且同时包含字母和数字', true); return; }
      /* 先读值再改按钮：router.refresh() 会重渲染并清空表单，不能再从 DOM 取值 */
      grade = document.getElementById('au-grade').value;
      prov = document.getElementById('au-prov').value;
      edi = document.getElementById('au-edi').value;
      if (!grade) { msg('请选择孩子的年级', true); return; }
      if (!prov) { msg('请选择省份', true); return; }
      if (!edi) { msg('请选择教育版本', true); return; }
    } else if (!pwd) { msg('请输入密码', true); return; }

    busy = true;
    const btn = document.querySelector('[data-act="auth-submit"]');
    if (btn) { btn.disabled = true; btn.textContent = '请稍候…'; }
    const body = tab === 'register'
      ? { phone: phone, password: pwd, grade: +grade, province: prov, edition: edi }
      : { phone: phone, password: pwd };
    const path = tab === 'register' ? '/api/auth/register' : '/api/auth/login';

    XY.api.post(path, body)
      .then(function (r) { return XY.auth.enter(r.user); })
      .then(function () { return XY.engine.load(); })
      .then(function () {
        busy = false;
        XY.sound.play('levelup');
        XY.router.home();
      })
      .catch(function (e) {
        busy = false;
        /* 恢复按钮文字与可用状态，否则会一直卡在「请稍候…」 */
        if (btn) { btn.disabled = false; btn.textContent = tab === 'register' ? '注册' : '登录'; }
        if (XY.router.cur && XY.router.cur.name === 'auth') {
          msg(e.message, true);
        } else {
          XY.router.go('auth', {}, true);
        }
      });
  };

  A.logout = function () {
    if (XY.STATIC) {
      XY.ui.modal('<h3>本地存档</h3><p>本页由 GitHub Pages 静态托管，进度保存在此浏览器。换设备可在家长中心「导出存档码」后导入。</p>' +
        '<button class="btn block ghost" data-act="modal-close">知道了</button>');
      return;
    }
    XY.ui.modal('<h3>退出登录？</h3><p>进度已同步到云端，换设备登录后可以继续。</p>' +
      '<button class="btn block danger" data-act="logout-yes">退出</button>' +
      '<button class="btn block ghost" data-act="modal-close">取消</button>');
  };
  A['logout-yes'] = function () { XY.ui.closeModal(); XY.auth.leave(); };
})();
