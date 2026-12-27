/* 星芽闯关 · 公共界面组件 + 首页 / 章节地图 / 结算 */
(function () {
  'use strict';
  const XY = window.XY;
  const S = (XY.screens = XY.screens || {});
  const A = (XY.acts = XY.acts || {});
  const E = XY.engine;

  /* ---------- 公共组件 ---------- */
  XY.ui = {
    header: function (title, back) {
      const st = XY.store.state, lv = XY.store.levelInfo();
      return '<div class="hd">' +
        (back
          ? '<button class="icon-btn" data-act="back" aria-label="返回">‹</button>'
          : '<button class="avatar" data-act="go" data-s="pet">' + XY.AVATARS[st.profile.avatar % XY.AVATARS.length] + '</button>') +
        '<div class="hd-mid"><div class="hd-name">' + XY.esc(st.profile.name) + ' · Lv.' + lv.level + '</div>' +
        '<div class="bar xp"><i style="width:' + lv.pct + '%"></i></div></div>' +
        '<div class="coin">🪙 ' + st.coins + '</div></div>' +
        (title ? '<div class="hd-title">' + title + '</div>' : '');
    },
    nav: function (active) {
      const items = [['home', '🏠', '首页'], ['wrong', '📕', '错题本'], ['pet', '🐾', '伙伴'], ['ach', '🏆', '成就'], ['parent', '👨‍👩‍👧', '家长']];
      return '<div class="nav">' + items.map(function (it) {
        return '<button class="' + (active === it[0] ? 'on' : '') + '" data-act="go" data-s="' + it[0] + '"><i>' + it[1] + '</i><b>' + it[2] + '</b></button>';
      }).join('') + '</div>';
    },
    modal: function (inner) {
      const el = document.getElementById('modal');
      el.innerHTML = '<div class="modal-card card">' + inner + '</div>';
      el.className = 'modal show';
    },
    closeModal: function () {
      const el = document.getElementById('modal');
      el.className = 'modal';
      el.innerHTML = '';
    },
    stars: function (n, big) {
      let s = '';
      for (let i = 0; i < 3; i++) s += '<span class="' + (i < n ? 'st-on' : 'st-off') + (big ? ' big' : '') + '">★</span>';
      return s;
    },
    optText: function (o) { return (o.h || '') + '<span>' + o.t + '</span>'; },
    gradeChips: function (cur, act, key) {
      const groups = [['小学', [1, 2, 3, 4, 5, 6]], ['初中', [7, 8, 9]], ['高中', [10, 11, 12]]];
      return '<div class="grade-groups">' + groups.map(function (gg) {
        return '<div class="gg"><span>' + gg[0] + '</span><div class="chips">' +
          gg[1].map(function (x) {
            return '<button class="chip' + (x === cur ? ' on' : '') + '" data-act="' + act + '" data-g="' + x + '"' +
              (key ? ' data-key="' + key + '"' : '') + '>' + x + '</button>';
          }).join('') + '</div></div>';
      }).join('') + '</div>';
    }
  };
  A['modal-close'] = function () { XY.ui.closeModal(); };
  A.back = function () { XY.router.back(); };
  A.go = function (d) { XY.sound.play('click'); XY.router.go(d.s, {}, true); };

  /* ---------- 首页 ---------- */
  function subjProgress(g, key) {
    const s = E.subject(g, key);
    let done = 0, total = 0;
    s.chapters.forEach(function (ch) {
      const lvs = E.levels(g, key, ch);
      total += lvs.length;
      lvs.forEach(function (lv) { if (E.levelDone(g, key, ch.id, lv.i)) done++; });
    });
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }

  S.home = {
    render: function () {
      const st = XY.store.state;
      const g = st.profile.grade;
      const gr = XY.curriculum.grade(g);
      const pet = XY.store.petInfo();
      const tasks = XY.store.tasks();
      const due = E.dueWrong().length;
      const today = XY.store.todayStat();
      const tmin = Math.round((today.sec || 0) / 60);

      let taskHtml = '';
      tasks.forEach(function (t) {
        taskHtml += '<div class="task' + (t.claimed ? ' claimed' : '') + '">' +
          '<div class="task-l"><b>' + t.name + '</b><div class="bar"><i style="width:' + Math.round(t.cur / t.max * 100) + '%"></i></div></div>' +
          (t.claimed ? '<span class="tag">已领取</span>'
            : '<button class="btn small' + (t.done ? '' : ' ghost') + '" data-act="claim" data-id="' + t.id + '"' + (t.done ? '' : ' disabled') + '>🪙 ' + t.coins + '</button>') +
          '</div>';
      });
      const allDone = tasks.every(function (t) { return t.claimed; });

      let subjCards = '';
      gr.subjects.forEach(function (s) {
        const p = subjProgress(g, s.key);
        subjCards += '<button class="subj" data-act="open-subj" data-key="' + s.key + '" style="--c:' + s.color + '">' +
          '<i>' + s.icon + '</i><b>' + s.name + '</b>' +
          '<div class="bar"><i style="width:' + p.pct + '%"></i></div>' +
          '<em>' + p.done + '/' + p.total + ' 关</em></button>';
      });

      /* 版本提示：选定的版本还没有题库时明确告知 */
      const meta = XY.meta || { editions: [] };
      const edKey = XY.auth && XY.auth.user ? XY.auth.user.edition : 'renjiao';
      const edObj = meta.editions.filter(function (e) { return e.key === edKey; })[0];
      const notice = edObj && !edObj.available
        ? '<div class="card notice"><b>📌 你选择的版本：' + XY.esc(edObj.name) + '</b>' +
          '<p class="hint">这个版本的题库还在整理中，目前先用「人教版 / 统编版」的内容学习。可以到家长中心切换版本。</p></div>'
        : '';

      const th = XY.theme.of(g);
      const stars = XY.store.stars();
      let doneLv = 0, totalLv = 0;
      gr.subjects.forEach(function (s) {
        s.chapters.forEach(function (ch) {
          const lvs = E.levels(g, s.key, ch);
          totalLv += lvs.length;
          lvs.forEach(function (lv) { if (E.levelDone(g, s.key, ch.id, lv.i)) doneLv++; });
        });
      });

      return XY.ui.header() + notice +
        '<div class="card"><div class="mascot-bubble">' + XY.art.companion(pet.level, 'happy', 84, g) +
          '<div class="bubble"><b>' + th.hi + '</b>' +
          '<div class="muted">' + th.name + ' · ' + g + ' 年级 · 伙伴 Lv.' + pet.level + '</div></div></div></div>' +
        '<div class="card"><div class="mode-grid">' +
          '<button class="mode pri" data-act="recommend"><i>🎯</i><b>今日闯关</b><span>按进度推荐一关</span></button>' +
          '<button class="mode" data-act="open-subj" data-key="math"><i>🗺️</i><b>自由探索</b><span>自己挑科目和章节</span></button>' +
        '</div></div>' +
        '<div class="card">' +
          '<div class="card-h"><b>📈 成长档案</b><span class="shield">🛡️ 护盾 ×' + (st.streak.shield || 0) + '</span></div>' +
          '<div class="growth">' +
            '<div><b>' + stars + '</b><span>星星</span></div>' +
            '<div><b>' + doneLv + '/' + totalLv + '</b><span>已通关</span></div>' +
            '<div><b>' + due + '</b><span>待复习</span></div>' +
            '<div><b>' + st.streak.days + ' 天</b><span>连续学习</span></div>' +
          '</div>' +
          '<p class="hint" style="margin-top:8px">漏了一天不要紧，护盾会自动保住连续记录；每连续 7 天补 1 个护盾（最多 2 个）。</p>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-h"><b>📚 ' + gr.name + '课程</b><span class="muted">切换年级</span></div>' +
          XY.ui.gradeChips(g, 'set-grade') +
          '<div class="subj-grid">' + subjCards + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-h"><b>📅 今日任务（可选）</b><span class="muted">已学 ' + tmin + ' 分钟</span></div>' +
          taskHtml +
          '<button class="btn gold block' + (allDone ? '' : ' ghost') + '" data-act="chest"' + (allDone ? '' : ' disabled') + '>🎁 全部完成领宝箱 +50</button>' +
        '</div>' +
        '<div class="card quick">' +
          '<button class="btn block" data-act="review-start" data-mode="due">📕 复习错题（' + due + ' 道待复习）</button>' +
        '</div>' +
        XY.ui.nav('home');
    }
  };

  A['set-grade'] = function (d) {
    XY.store.state.profile.grade = +d.g;
    XY.store.save();
    XY.sound.play('click');
    XY.router.refresh();
  };
  A['open-subj'] = function (d) {
    XY.sound.play('click');
    XY.router.go('map', { key: d.key, g: XY.store.state.profile.grade });
  };
  A.claim = function (d) {
    const t = XY.store.tasks().filter(function (x) { return x.id === d.id; })[0];
    if (!t || !t.done || t.claimed) return;
    XY.store.state.daily.claimed[d.id] = true;
    XY.store.state.coins += t.coins;
    XY.store.save();
    XY.sound.play('coin');
    XY.toast('获得 ' + t.coins + ' 金币');
    XY.router.refresh();
  };
  A.chest = function () {
    const st = XY.store.state;
    if (st.daily.chest) return;
    const ok = XY.store.tasks().every(function (t) { return t.claimed; });
    if (!ok) return;
    st.daily.chest = true;
    st.coins += 50;
    XY.store.save();
    XY.sound.play('levelup');
    XY.fx.confetti();
    XY.toast('宝箱开启！+50 金币');
    XY.router.refresh();
  };
  A.recommend = function () {
    const g = XY.store.state.profile.grade;
    const gr = XY.curriculum.grade(g);
    for (let i = 0; i < gr.subjects.length; i++) {
      const s = gr.subjects[i];
      for (let c = 0; c < s.chapters.length; c++) {
        if (!E.chapterUnlocked(g, s.key, c)) break;
        const ch = s.chapters[c];
        const lvs = E.levels(g, s.key, ch);
        for (let l = 0; l < lvs.length; l++) {
          if (E.levelUnlocked(g, s.key, ch.id, l) && !E.levelDone(g, s.key, ch.id, l)) {
            return A.play({ g: g, key: s.key, ch: ch.id, li: l });
          }
        }
      }
    }
    XY.toast('这一年级都通关啦，换个年级看看');
  };

  /* ---------- 章节地图 ---------- */
  S.map = {
    render: function (p) {
      const g = p.g || XY.store.state.profile.grade;
      const sub = E.subject(g, p.key);
      if (!sub) return XY.ui.header('课程', true) + '<div class="card">这个年级没有这门学科</div>';
      const gname = XY.curriculum.grade(g).name;
      let chs = '';
      sub.chapters.forEach(function (ch, ci) {
        const open = E.chapterUnlocked(g, p.key, ci);
        const lvs = E.levels(g, p.key, ch);
        const pr = E.chapterProgress(g, p.key, ch);
        let nodes = '';
        lvs.forEach(function (lv) {
          const id = E.levelId(g, p.key, ch.id, lv.i);
          const rec = XY.store.state.progress[id];
          const unlocked = open && E.levelUnlocked(g, p.key, ch.id, lv.i);
          nodes += '<button class="node' + (lv.type === 'boss' ? ' boss' : '') + (rec && rec.done ? ' done' : '') + (unlocked ? '' : ' lock') + '"' +
            (unlocked ? ' data-act="play" data-g="' + g + '" data-key="' + p.key + '" data-ch="' + ch.id + '" data-li="' + lv.i + '"' : ' disabled') + '>' +
            '<b>' + (unlocked ? (lv.type === 'boss' ? '👑' : lv.i + 1) : '🔒') + '</b>' +
            '<em>' + (rec && rec.done ? XY.ui.stars(rec.stars) : '<i>' + lv.size + '题</i>') + '</em></button>';
        });
        chs += '<div class="card ch' + (open ? '' : ' lock') + '">' +
          '<div class="ch-h"><span class="ch-n">' + (ci + 1) + '</span><b>' + ch.name + '</b>' +
          '<span class="muted">' + pr.done + '/' + pr.total + '</span></div>' +
          '<div class="nodes">' + nodes + '</div></div>';
      });
      return XY.ui.header(sub.icon + ' ' + gname + sub.name, true) +
        XY.ui.gradeChips(g, 'map-grade', p.key) + chs;
    }
  };
  A['map-grade'] = function (d) { XY.sound.play('click'); XY.router.go('map', { key: d.key, g: +d.g }, true); };

  A.play = function (d) {
    const g = +d.g, key = d.key, ch = d.ch, li = +d.li;
    if (E.overLimit()) {
      XY.ui.modal('<h3>👀 该休息啦</h3><p>今天已经学了 ' + E.todayMinutes() + ' 分钟，超过家长设定的时长。休息一下眼睛，明天再来闯关吧！</p>' +
        '<button class="btn block" data-act="modal-close">好的</button>');
      return;
    }
    XY.sound.play('click');
    E.ensure(key).then(function () {
      const info = E.build(g, key, ch, li);
      if (!info.questions.length) { XY.toast('这一关暂时没有题目'); return; }
      XY.router.go('battle', { info: info });
    }).catch(function (e) { XY.toast(e.message); });
  };

  /* ---------- 结算 ---------- */
  S.result = {
    render: function (p) {
      const res = p.res, out = p.out, info = p.info;
      const mm = Math.floor((res.timeSec || 0) / 60), ss = (res.timeSec || 0) % 60;
      const tmin = E.todayMinutes();
      const rest = tmin >= 15
        ? '<p class="hint" style="margin-top:10px">🌿 今天已经学了 ' + tmin + ' 分钟，起来活动一下眼睛，明天再来。</p>'
        : '';
      let wrongHtml = '';
      (res.wrongs || []).slice(0, 8).forEach(function (q) {
        wrongHtml += '<div class="wrong-item"><div class="wi-q">' + q.stem + '</div>' +
          '<div class="wi-a">✅ ' + XY.ui.optText(q.options[q.answer]) + '</div>' +
          (q.explain ? '<div class="wi-e">' + q.explain + '</div>' : '') + '</div>';
      });
      let achHtml = '';
      (out.newAch || []).forEach(function (id) {
        const a = XY.ACH.filter(function (x) { return x.id === id; })[0];
        if (a) achHtml += '<div class="ach-new"><i>' + a.icon + '</i><b>解锁成就：' + a.name + '</b><span>' + a.desc + '</span></div>';
      });
      return XY.ui.header(info.reviewMode ? '错题复习' : '闯关结果', true) +
        '<div class="card result ' + (res.cleared ? 'win' : 'lose') + '">' +
          '<div class="res-title">' + (res.cleared ? '🎉 闯关成功！' : '💪 差一点点') + '</div>' +
          (res.cleared ? '<div class="res-stars">' + XY.ui.stars(out.stars, true) + '</div>' : '') +
          '<div class="res-name">' + XY.esc(info.name) + '</div>' +
          '<div class="res-stats">' +
            '<div><b>' + res.correct + '/' + res.total + '</b><span>答对</span></div>' +
            '<div><b>' + Math.round(out.acc * 100) + '%</b><span>正确率</span></div>' +
            '<div><b>' + res.bestCombo + '</b><span>最高连击</span></div>' +
            '<div><b>' + mm + ':' + XY.pad2(ss) + '</b><span>用时</span></div>' +
          '</div>' +
          '<div class="res-rw"><span>🪙 +' + out.coins + '</span><span>⭐ 经验 +' + out.xp + '</span></div>' +
          rest +
        '</div>' + achHtml +
        (wrongHtml ? '<div class="card"><div class="card-h"><b>📕 本关错题（已进错题本）</b></div>' + wrongHtml + '</div>' : '') +
        '<div class="card">' +
          (info.reviewMode
            ? '<button class="btn block" data-act="go" data-s="wrong">返回错题本</button>'
            : '<button class="btn block" data-act="again">再战一次</button>' +
              '<button class="btn block ghost" data-act="to-map">返回章节</button>') +
        '</div>';
    },
    after: function (p) {
      if (p.res.cleared) { XY.fx.confetti(); }
    }
  };
  A.again = function () {
    const p = XY.router.cur.params;
    if (!p || !p.info) return XY.router.home();
    A.play({ g: p.info.g, key: p.info.key, ch: p.info.chId, li: p.info.li });
  };
  A['to-map'] = function () {
    const p = XY.router.cur.params;
    if (!p || !p.info) return XY.router.home();
    XY.router.go('map', { key: p.info.key, g: p.info.g }, true);
  };
})();
