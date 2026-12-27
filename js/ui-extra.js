/* 星芽闯关 · 错题本 / 伙伴 / 成就 / 家长中心 */
(function () {
  'use strict';
  const XY = window.XY;
  const S = (XY.screens = XY.screens || {});
  const A = (XY.acts = XY.acts || {});
  const E = XY.engine;
  let parentUnlocked = false;

  function dateStr(ts) { const d = new Date(ts); return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function pct(a, b) { return b ? Math.round(a / b * 100) + '%' : '—'; }
  const SUBNAME = { math: '数学', chinese: '语文', english: '英语', science: '科学' };

  /* ---------- 错题本 ---------- */
  let wrongList = [];
  S.wrong = {
    render: function () {
      const all = E.wrongs();
      const due = E.dueWrong();
      wrongList = all.slice().sort(function (a, b) { return (b.wrong || 0) - (a.wrong || 0); });
      let list = '';
      wrongList.slice(0, 60).forEach(function (w, i) {
        const dueTxt = (w.next || 0) <= Date.now() ? '现在该复习' : '下次复习：' + dateStr(w.next);
        list += '<div class="wrong-item">' +
          '<div class="wi-q">' + w.q.stem + '</div>' +
          '<div class="wi-a">✅ ' + XY.ui.optText(w.q.options[w.q.answer]) + '</div>' +
          (w.q.explain ? '<div class="wi-e">' + w.q.explain + '</div>' : '') +
          '<div class="wi-f"><span class="tag warn">错 ' + (w.wrong || 1) + ' 次</span>' +
          '<span class="tag">' + (SUBNAME[w.key] || '综合') + ' · ' + (w.g ? w.g + '年级' : '') + '</span>' +
          '<span class="muted">' + dueTxt + '</span>' +
          '<button class="mini" data-act="wrong-del" data-i="' + i + '" aria-label="删除">🗑️</button></div></div>';
      });
      return XY.ui.header('📕 错题本', true) +
        '<div class="card">' +
          '<div class="card-h"><b>共 ' + all.length + ' 道错题</b><span class="muted">待复习 ' + due.length + ' 道</span></div>' +
          '<p class="hint">答错的题会自动进来，按遗忘曲线隔天再推给你。连续答对 3 次就移出错题本。</p>' +
          '<button class="btn block" data-act="review-start" data-mode="due"' + (due.length ? '' : ' disabled') + '>开始复习（' + due.length + ' 道）</button>' +
          '<button class="btn block ghost" data-act="review-start" data-mode="all"' + (all.length ? '' : ' disabled') + '>全部重练</button>' +
        '</div>' +
        (list ? '<div class="card">' + list + '</div>' : '<div class="card empty">还没有错题，去闯几关吧！</div>') +
        XY.ui.nav('wrong');
    }
  };
  A['wrong-del'] = function (d) {
    const w = wrongList[+d.i];
    if (!w) return;
    E.removeWrong(w.k);
    XY.toast('已移出错题本');
    XY.router.refresh();
  };
  A['review-start'] = function (d) {
    const list = (d.mode === 'all' ? E.wrongs() : E.dueWrong()).slice(0, 20);
    if (!list.length) { XY.toast('暂时没有需要复习的错题'); return; }
    const qs = XY.rand.shuffle(Math.random, list).map(function (w) {
      return Object.assign({}, w.q, { review: true, wrongKey: w.k });
    });
    XY.router.go('battle', {
      info: { g: 0, key: 'review', chId: '', li: 0, isBoss: false, reviewMode: true, name: '错题复习', questions: qs }
    });
  };

  /* ---------- 伙伴 ---------- */
  S.pet = {
    render: function () {
      const st = XY.store.state, pet = XY.store.petInfo();
      const g = st.profile.grade;
      const th = XY.theme.of(g);
      return XY.ui.header('🐾 我的伙伴', true) +
        '<div class="card pet-big">' +
          '<div class="pet-stage">' + XY.art.companion(pet.level, 'happy', 170, g) + '</div>' +
          '<b class="pet-name">' + XY.esc(st.pet.name) + '</b>' +
          '<span class="muted">Lv.' + pet.level + ' · ' + th.mascotName + '（' + g + ' 年级形象）</span>' +
          '<div class="bar wide"><i style="width:' + pet.pct + '%"></i></div>' +
          '<span class="muted">成长值 ' + pet.cur + ' / ' + pet.need + '</span>' +
          '<button class="btn block" data-act="pet-feed">🍖 喂食（20 金币）</button>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-h"><b>✨ 伙伴技能</b></div>' +
          '<p class="hint">战斗中每连对 5 题，伙伴会发动一次助战，帮你排除 1 个错误选项；伙伴到 6 级后一次排除 2 个。</p>' +
          '<p class="hint">3 级解锁围巾，5 级解锁皇冠，8 级解锁星光。伙伴形象会随年级自动更换：1 年级糯米兔 → 6 年级霓。</p>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-h"><b>改名字</b></div>' +
          '<div class="row"><input id="pet-name" class="input" maxlength="8" value="' + XY.esc(st.pet.name) + '">' +
          '<button class="btn small" data-act="pet-rename">保存</button></div>' +
        '</div>' +
        XY.ui.nav('pet');
    }
  };
  A['pet-feed'] = function () {
    const st = XY.store.state;
    if (st.coins < 20) { XY.toast('金币不够，去闯关赚金币吧'); return; }
    if (XY.store.petInfo().level >= 10) { XY.toast('伙伴已经满级啦'); return; }
    const before = XY.store.petInfo().level;
    st.coins -= 20;
    st.pet.exp += 30;
    XY.store.save();
    const after = XY.store.petInfo().level;
    if (after > before) { XY.sound.play('levelup'); XY.fx.confetti(); XY.toast('伙伴升到 ' + after + ' 级！'); }
    else { XY.sound.play('coin'); XY.toast('伙伴很开心'); }
    XY.router.refresh();
  };
  A['pet-type'] = function (d) {
    const st = XY.store.state;
    st.pet.type = d.t;
    st.pet.name = XY.PETS[d.t].def;
    XY.store.save();
    XY.sound.play('click');
    XY.router.refresh();
  };
  A['pet-rename'] = function () {
    const el = document.getElementById('pet-name');
    const v = (el.value || '').trim().slice(0, 8);
    if (!v) { XY.toast('名字不能为空'); return; }
    XY.store.state.pet.name = v;
    XY.store.save();
    XY.toast('已保存');
    XY.router.refresh();
  };

  /* ---------- 成就 ---------- */
  S.ach = {
    render: function () {
      const st = XY.store.state;
      let html = '';
      XY.ACH.forEach(function (a) {
        const on = !!st.ach[a.id];
        html += '<div class="ach' + (on ? ' on' : '') + '"><i>' + a.icon + '</i><b>' + a.name + '</b><span>' + a.desc + '</span>' +
          (on ? '<em>已解锁</em>' : '<em class="lock">未解锁</em>') + '</div>';
      });
      const got = XY.ACH.filter(function (a) { return st.ach[a.id]; }).length;
      return XY.ui.header('🏆 成就', true) +
        '<div class="card"><div class="card-h"><b>已解锁 ' + got + ' / ' + XY.ACH.length + '</b>' +
        '<span class="muted">⭐ ' + XY.store.stars() + ' 颗星</span></div>' +
        '<div class="ach-grid">' + html + '</div></div>' + XY.ui.nav('ach');
    }
  };

  /* ---------- 家长中心 ---------- */
  function pinView() {
    const st = XY.store.state;
    const first = !st.settings.pin;
    return XY.ui.header('👨‍👩‍👧 家长中心', true) +
      '<div class="card">' +
        '<h3>' + (first ? '首次进入，请设置 4 位密码' : '请输入家长密码') + '</h3>' +
        '<div class="row"><input id="pin" class="input" type="tel" maxlength="4" inputmode="numeric" placeholder="4 位数字"></div>' +
        '<button class="btn block" data-act="pin-ok">进入</button>' +
        (first ? '' : '<p class="hint">忘记密码？清除浏览器站点数据即可重置。</p>') +
      '</div>' + XY.ui.nav('parent');
  }

  function reportView() {
    const st = XY.store.state;
    const u = (XY.auth && XY.auth.user) || { phone: '', province: '', edition: 'renjiao' };
    const t = XY.store.todayStat();
    const lim = st.settings.limitMin;
    let subj = '';
    Object.keys(SUBNAME).forEach(function (k) {
      const s = st.stats.bySubject[k];
      if (!s || !s.n) return;
      subj += '<div class="stat-row"><b>' + SUBNAME[k] + '</b><div class="bar"><i style="width:' + Math.round(s.c / s.n * 100) + '%"></i></div>' +
        '<span>' + pct(s.c, s.n) + '（' + s.n + ' 题）</span></div>';
    });
    const limits = [[0, '不限'], [15, '15 分钟'], [30, '30 分钟'], [45, '45 分钟'], [60, '60 分钟']];
    let customInfo = '';
    const cb = XY.store.customBank();
    Object.keys(cb).forEach(function (k) { customInfo += k + '：' + cb[k].length + ' 题　'; });

    return XY.ui.header('👨‍👩‍👧 家长中心', true) +
      '<div class="card">' +
        '<div class="card-h"><b>📊 今日学习</b><span class="muted">' + XY.today() + '</span></div>' +
        '<div class="res-stats">' +
          '<div><b>' + (t.n || 0) + '</b><span>答题</span></div>' +
          '<div><b>' + pct(t.c || 0, t.n || 0) + '</b><span>正确率</span></div>' +
          '<div><b>' + (t.levels || 0) + '</b><span>通关</span></div>' +
          '<div><b>' + Math.round((t.sec || 0) / 60) + ' 分</b><span>时长</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><b>📈 累计</b><span class="muted">连续打卡 ' + st.streak.days + ' 天</span></div>' +
        '<div class="res-stats">' +
          '<div><b>' + st.stats.total + '</b><span>总答题</span></div>' +
          '<div><b>' + pct(st.stats.correct, st.stats.total) + '</b><span>正确率</span></div>' +
          '<div><b>' + st.stats.bestCombo + '</b><span>最高连击</span></div>' +
          '<div><b>' + Object.keys(st.wrong).length + '</b><span>错题</span></div>' +
        '</div>' + (subj || '<p class="hint">还没有各科数据</p>') +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><b>⚙️ 设置</b></div>' +
        '<div class="set-row"><span>音效</span><button class="switch' + (st.settings.sound ? ' on' : '') + '" data-act="toggle" data-k="sound"></button></div>' +
        '<div class="set-row"><span>答题倒计时</span><button class="switch' + (st.settings.timer ? ' on' : '') + '" data-act="toggle" data-k="timer"></button></div>' +
        '<div class="set-row"><span>语音读题</span><button class="switch' + (st.settings.speech ? ' on' : '') + '" data-act="toggle" data-k="speech"></button></div>' +
        '<div class="set-row"><span>每日时长上限</span><span class="chips">' +
          limits.map(function (l) { return '<button class="chip' + (lim === l[0] ? ' on' : '') + '" data-act="set-limit" data-v="' + l[0] + '">' + l[1] + '</button>'; }).join('') +
        '</span></div>' +
        '<div class="set-row"><span>孩子昵称</span><span class="row"><input id="pf-name" class="input" maxlength="8" value="' + XY.esc(st.profile.name) + '">' +
          '<button class="btn small" data-act="pf-save">保存</button></span></div>' +
        '<div class="set-row"><span>头像</span><span class="chips">' +
          XY.AVATARS.map(function (a, i) { return '<button class="chip' + (st.profile.avatar === i ? ' on' : '') + '" data-act="pf-avatar" data-i="' + i + '">' + a + '</button>'; }).join('') +
        '</span></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><b>📥 导入自己的题库</b></div>' +
        '<p class="hint">每行一题，JSON 数组格式：["章节id", "题干", ["选项A","选项B","选项C","选项D"], "正确答案文本", "解析"]。章节 id 见下方提示。</p>' +
        '<div class="row"><select id="ib-sub" class="input">' +
          Object.keys(SUBNAME).map(function (k) { return '<option value="' + k + '">' + SUBNAME[k] + '</option>'; }).join('') +
        '</select><select id="ib-g" class="input">' +
          [1, 2, 3, 4, 5, 6].map(function (g) { return '<option value="' + g + '">' + g + ' 年级</option>'; }).join('') +
        '</select></div>' +
        '<textarea id="ib-json" class="input area" placeholder=\'[["m1c1","1+1=?",["1","2","3","4"],"2","解析"]]\'></textarea>' +
        '<button class="btn block" data-act="import-bank">导入</button>' +
        '<p class="hint" id="ib-tip">章节 id 示例：' + chapterIdsTip() + '</p>' +
        (customInfo ? '<p class="hint">已导入：' + customInfo + '<button class="mini" data-act="clear-custom">清空</button></p>' : '') +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><b>💾 存档</b></div>' +
        '<button class="btn block ghost" data-act="export">导出存档码</button>' +
        '<textarea id="save-code" class="input area" placeholder="把存档码粘贴到这里，然后点导入"></textarea>' +
        '<button class="btn block ghost" data-act="import-save">导入存档码</button>' +
        '<button class="btn block danger" data-act="reset-all">清空全部进度</button>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-h"><b>👤 账号</b><span class="muted">' + XY.esc(u.phone) + ' · ' + XY.esc(u.province) + '</span></div>' +
        '<div class="set-row"><span>教育版本</span><select id="pf-edition" class="input" style="max-width:210px">' +
          (XY.meta ? XY.meta.editions : []).map(function (e) {
            return '<option value="' + XY.esc(e.key) + '"' + (e.key === u.edition ? ' selected' : '') + '>' +
              XY.esc(e.name) + (e.available ? '' : '（整理中）') + '</option>';
          }).join('') +
        '</select></div>' +
        '<button class="btn small" data-act="pf-edition-save">保存版本</button>' +
        '<button class="btn block danger" data-act="logout">退出登录</button>' +
      '</div>' +
      '<div class="card about">' +
        '<div class="card-h"><b>ℹ️ 关于与数据来源</b></div>' +
        '<p class="hint">题库与知识结构来自开源项目 <b>cn-math-taxonomy</b>（CC BY-NC 4.0，非商业使用需署名）。' +
        '其题目由 AI 生成、未经教师逐题审核，孩子遇到可疑题目请点 🚩 标记；正式考试请以教材和老师要求为准。</p>' +
        '<p class="hint">数学「计算特训」章节的题目由本程序实时生成并自动验算。</p>' +
        '<button class="btn block ghost" data-act="parent-lock">退出家长中心</button>' +
      '</div>';
  }
  function chapterIdsTip() {
    const s = E.subject(1, 'math');
    if (!s) return '';
    return s.chapters.slice(0, 3).map(function (c) { return c.id + '=' + c.name; }).join('，');
  }

  S.parent = {
    render: function () { return parentUnlocked ? reportView() : pinView(); }
  };
  A['pin-ok'] = function () {
    const el = document.getElementById('pin');
    const v = (el.value || '').trim();
    if (!/^\d{4}$/.test(v)) { XY.toast('请输入 4 位数字'); return; }
    const st = XY.store.state;
    if (!st.settings.pin) { st.settings.pin = v; XY.store.save(); parentUnlocked = true; XY.toast('密码已设置'); }
    else if (st.settings.pin === v) parentUnlocked = true;
    else { XY.toast('密码不对'); return; }
    XY.router.refresh();
  };
  A['parent-lock'] = function () { parentUnlocked = false; XY.router.refresh(); };
  A.toggle = function (d) {
    const s = XY.store.state.settings;
    s[d.k] = !s[d.k];
    XY.store.save();
    XY.router.refresh();
  };
  A['set-limit'] = function (d) {
    XY.store.state.settings.limitMin = +d.v;
    XY.store.save();
    XY.router.refresh();
  };
  A['pf-save'] = function () {
    const v = (document.getElementById('pf-name').value || '').trim().slice(0, 8);
    if (!v) { XY.toast('昵称不能为空'); return; }
    XY.store.state.profile.name = v;
    XY.store.save();
    XY.toast('已保存');
    XY.router.refresh();
  };
  A['pf-avatar'] = function (d) {
    XY.store.state.profile.avatar = +d.i;
    XY.store.save();
    XY.router.refresh();
  };
  A['pf-edition-save'] = function () {
    const v = document.getElementById('pf-edition').value;
    /* 静态托管下版本只影响本机展示，直接改本地登录态即可 */
    if (XY.STATIC) {
      XY.auth.user.edition = v;
      XY.toast('已保存（本地）');
      XY.router.refresh();
      return;
    }
    XY.api.put('/api/auth/profile', { edition: v })
      .then(function (r) { XY.auth.user = r.user; XY.toast('已保存'); XY.router.refresh(); })
      .catch(function (e) { XY.toast(e.message); });
  };
  A['import-bank'] = function () {
    const sub = document.getElementById('ib-sub').value;
    const g = +document.getElementById('ib-g').value;
    const raw = (document.getElementById('ib-json').value || '').trim();
    if (!raw) { XY.toast('请先粘贴题库 JSON'); return; }
    let rows;
    try { rows = JSON.parse(raw); } catch (e) { XY.toast('JSON 格式不对：' + e.message); return; }
    if (!Array.isArray(rows)) { XY.toast('需要是一个数组'); return; }
    const s = E.subject(g, sub);
    if (!s) { XY.toast('这个年级没有这门学科'); return; }
    const ids = s.chapters.map(function (c) { return c.id; });
    const ok = rows.filter(function (r) { return ids.indexOf(r[0] || (r && r.ch)) >= 0; });
    if (!ok.length) { XY.toast('没有找到匹配的章节 id'); return; }
    XY.store.addCustom(sub, g, ok);
    if (E.invalidate) E.invalidate();
    document.getElementById('ib-json').value = '';
    XY.toast('成功导入 ' + ok.length + ' 题' + (ok.length < rows.length ? '（' + (rows.length - ok.length) + ' 题章节 id 不匹配被跳过）' : ''));
    XY.router.refresh();
  };
  A['clear-custom'] = function () {
    XY.ui.modal('<h3>清空导入的题库？</h3><p>只删除你自己导入的题目，不影响内置题库。</p>' +
      '<button class="btn block danger" data-act="clear-custom-yes">清空</button><button class="btn block ghost" data-act="modal-close">取消</button>');
  };
  A['clear-custom-yes'] = function () {
    XY.store.clearCustom();
    if (E.invalidate) E.invalidate();
    XY.ui.closeModal();
    XY.toast('已清空');
    XY.router.refresh();
  };
  A.export = function () {
    const el = document.getElementById('save-code');
    el.value = XY.store.exportCode();
    el.select();
    XY.toast('存档码已生成，长按复制');
  };
  A['import-save'] = function () {
    const v = (document.getElementById('save-code').value || '').trim();
    if (!v) { XY.toast('请先粘贴存档码'); return; }
    try { XY.store.importCode(v); XY.toast('导入成功'); XY.router.refresh(); }
    catch (e) { XY.toast('导入失败：' + e.message); }
  };
  A['reset-all'] = function () {
    XY.ui.modal('<h3>清空全部进度？</h3><p>闯关记录、错题本、金币、伙伴都会被清空，且无法恢复。建议先导出存档码。</p>' +
      '<button class="btn block danger" data-act="reset-yes">确定清空</button><button class="btn block ghost" data-act="modal-close">取消</button>');
  };
  A['reset-yes'] = function () {
    XY.store.reset();
    if (E.invalidate) E.invalidate();
    XY.ui.closeModal();
    XY.toast('已清空');
    XY.router.home();
  };
})();
