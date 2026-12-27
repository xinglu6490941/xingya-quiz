/* 星芽闯关 · 引擎：关卡、出题、错题间隔重复、结算、成就 */
(function () {
  'use strict';
  const XY = window.XY;
  const E = (XY.engine = {});
  const DAY = 86400000;
  const SRS = [0, 1, 2, 4, 7, 15];   // 错题复习间隔（天）

  XY.ACH = [
    { id: 'first', icon: '🌱', name: '初出茅庐', desc: '完成第一关' },
    { id: 'combo10', icon: '🔥', name: '十连击', desc: '单局连对 10 题' },
    { id: 'combo25', icon: '⚡', name: '火力全开', desc: '单局连对 25 题' },
    { id: 'q100', icon: '💯', name: '百题斩', desc: '累计答对 100 题' },
    { id: 'q500', icon: '🏅', name: '五百题', desc: '累计答对 500 题' },
    { id: 'perfect', icon: '⭐', name: '满分通关', desc: '一关全部答对' },
    { id: 'boss', icon: '👑', name: 'Boss 猎手', desc: '击败一个 Boss' },
    { id: 'review10', icon: '🛠️', name: '错题克星', desc: '累计复习对 10 道错题' },
    { id: 'streak3', icon: '📅', name: '坚持三天', desc: '连续打卡 3 天' },
    { id: 'streak7', icon: '🗓️', name: '一周不断', desc: '连续打卡 7 天' },
    { id: 'pet5', icon: '🐾', name: '好伙伴', desc: '伙伴升到 5 级' },
    { id: 'stars30', icon: '🌟', name: '星星收集者', desc: '累计获得 30 颗星' }
  ];

  E.load = function () { return XY.loadScript('data/curriculum.js'); };
  E.ensure = function (sub) {
    return XY.loadScript('data/bank_' + sub + '.js').then(function () { E.invalidate(); });
  };

  E.subject = function (g, key) {
    const gr = XY.curriculum && XY.curriculum.grade(g);
    if (!gr) return null;
    return gr.subjects.filter(function (s) { return s.key === key; })[0] || null;
  };
  E.chapter = function (g, key, chId) {
    const s = E.subject(g, key);
    if (!s) return null;
    return s.chapters.filter(function (c) { return c.id === chId; })[0] || null;
  };

  /* ---------- 题库 ---------- */
  E.qKey = function (q, key, g) { return key + '|' + g + '|' + (q.id || q.gen || '') + '|' + q.stem; };
  E.isFlagged = function (q, key, g) {
    const f = XY.store.state.flags;
    return !!(f && f[E.qKey(q, key, g)]);
  };
  E.flag = function (q, key, g) {
    const st = XY.store.state;
    st.flags = st.flags || {};
    st.flags[E.qKey(q, key, g)] = Date.now();
    XY.store.save();
  };
  let poolCache = {};
  E.invalidate = function () { poolCache = {}; };
  E.rawPool = function (key, g, chId) {
    const ck = key + '|' + g;
    if (!poolCache[ck]) {
      const b = (XY.bank && XY.bank[key] && XY.bank[key][g]) || [];
      const custom = XY.store.customBank()[key + g] || [];
      poolCache[ck] = b.concat(custom.length ? XY.normRows(key, g, custom) : []);
    }
    const all = poolCache[ck];
    return chId ? all.filter(function (q) { return q.ch === chId; }) : all;
  };
  E.pool = function (key, g, chId) {
    return E.rawPool(key, g, chId).filter(function (q) { return !E.isFlagged(q, key, g); });
  };

  /* ---------- 关卡 ---------- */
  E.levelId = function (g, key, chId, li) { return g + '.' + key + '.' + chId + '.' + li; };
  E.levels = function (g, key, ch) {
    const out = [];
    if (ch.gens) {
      const sizes = g <= 2 ? [8, 8, 10, 10, 12] : [10, 10, 12, 12, 15];
      for (let i = 0; i < 5; i++) {
        out.push({ i: i, type: i === 4 ? 'boss' : 'normal', size: sizes[i], name: i === 4 ? 'Boss 战' : '第 ' + (i + 1) + ' 关' });
      }
      return out;
    }
    const total = ch.n || 0;
    const size = XY.clamp(Math.ceil(total / 6), 5, 10);
    const n = Math.max(1, Math.ceil(total / size));
    for (let i = 0; i < n; i++) {
      out.push({ i: i, type: 'normal', size: Math.max(1, Math.min(size, total - i * size)), name: '第 ' + (i + 1) + ' 关' });
    }
    if (total >= 8) out.push({ i: n, type: 'boss', size: Math.min(10, total), name: 'Boss 战' });
    return out;
  };
  E.levelDone = function (g, key, chId, li) {
    const p = XY.store.state.progress[E.levelId(g, key, chId, li)];
    return !!(p && p.done);
  };
  E.levelUnlocked = function (g, key, chId, li) {
    if (li === 0) return true;
    return E.levelDone(g, key, chId, li - 1);
  };
  E.chapterUnlocked = function (g, key, ci) {
    if (ci === 0) return true;
    const s = E.subject(g, key);
    const prev = s.chapters[ci - 1];
    const lvs = E.levels(g, key, prev);
    for (let i = 0; i < lvs.length; i++) if (E.levelDone(g, key, prev.id, i)) return true;
    return false;
  };
  E.chapterProgress = function (g, key, ch) {
    const lvs = E.levels(g, key, ch);
    let done = 0, stars = 0;
    lvs.forEach(function (lv) {
      const p = XY.store.state.progress[E.levelId(g, key, ch.id, lv.i)];
      if (p && p.done) { done++; stars += p.stars || 0; }
    });
    return { done: done, total: lvs.length, stars: stars, maxStars: lvs.length * 3 };
  };

  /* ---------- 出题 ---------- */
  E.build = function (g, key, chId, li) {
    const ch = E.chapter(g, key, chId);
    const lvs = E.levels(g, key, ch);
    const lv = lvs[li];
    const rng = XY.rng((Date.now() ^ Math.abs(XY.hashStr(chId + '|' + li))) >>> 0);
    let qs = [];
    if (ch.gens) {
      const use = ch.gens.slice(0, Math.max(1, Math.ceil((li + 1) / lvs.length * ch.gens.length)));
      for (let i = 0; i < lv.size; i++) {
        const gid = XY.rand.pick(rng, use);
        const q = XY.gens[gid].make(rng);
        q.gen = gid; q.id = 'gen-' + gid;
        qs.push(q);
      }
    } else {
      let pool = E.pool(key, g, chId);
      if (!pool.length) pool = E.rawPool(key, g, chId);
      if (lv.type === 'boss') pool = XY.rand.shuffle(rng, pool).slice(0, lv.size);
      else pool = pool.slice(li * lv.size, li * lv.size + lv.size);
      qs = pool.map(function (q) { return Object.assign({}, q); });
    }
    /* 把到期的错题混进来（每关最多 2 题） */
    const due = E.dueWrong(key, g);
    const inj = Math.min(2, due.length, Math.floor(qs.length / 3));
    for (let i = 0; i < inj; i++) {
      const w = due[i];
      qs[qs.length - 1 - i] = Object.assign({}, w.q, { review: true, wrongKey: w.k });
    }
    return { g: g, key: key, chId: chId, li: li, isBoss: lv.type === 'boss', name: ch.name + ' · ' + lv.name, questions: qs };
  };

  /* ---------- 错题本（间隔重复） ---------- */
  E.wrongs = function () {
    const w = XY.store.state.wrong;
    return Object.keys(w).map(function (k) { return Object.assign({ k: k }, w[k]); });
  };
  E.dueWrong = function (key, g) {
    const now = Date.now();
    return E.wrongs().filter(function (w) {
      return (!key || w.key === key) && (!g || w.g === g) && (w.next || 0) <= now;
    }).sort(function (a, b) { return (b.wrong || 0) - (a.wrong || 0); });
  };
  E.addWrong = function (q, key, g, chId) {
    const st = XY.store.state;
    const k = E.qKey(q, key, g);
    const it = st.wrong[k] || {
      q: { stem: q.stem, options: q.options, answer: q.answer, explain: q.explain, tag: q.tag || '', id: q.id, gen: q.gen },
      key: key, g: g, ch: chId, wrong: 0, box: 0, next: 0, added: Date.now()
    };
    it.wrong = (it.wrong || 0) + 1;
    it.box = 0;
    it.next = Date.now();
    st.wrong[k] = it;
  };
  E.review = function (k, ok) {
    const st = XY.store.state, it = st.wrong[k];
    if (!it) return;
    if (ok) {
      it.box = Math.min(SRS.length - 1, (it.box || 0) + 1);
      it.next = Date.now() + SRS[it.box] * DAY;
      if (it.box >= 3) delete st.wrong[k];
      st.stats.reviewed = (st.stats.reviewed || 0) + 1;
    } else {
      it.wrong = (it.wrong || 0) + 1;
      it.box = 0;
      it.next = Date.now();
    }
  };
  E.removeWrong = function (k) { delete XY.store.state.wrong[k]; XY.store.save(); };

  /* ---------- 结算 ---------- */
  E.finish = function (info, res) {
    const st = XY.store.state;
    const acc = res.total ? res.correct / res.total : 0;
    let stars = 0;
    if (res.cleared) stars = res.correct === res.total ? 3 : (acc >= 0.8 ? 2 : 1);
    const id = info.reviewMode ? null : E.levelId(info.g, info.key, info.chId, info.li);
    const prev = id ? st.progress[id] : null;
    if (res.cleared && id) {
      st.progress[id] = {
        stars: Math.max(prev ? prev.stars : 0, stars),
        best: Math.max(prev ? prev.best : 0, Math.round(acc * 100)),
        done: true, at: Date.now()
      };
    }
    const coins = res.correct * 2 + (res.cleared ? stars * 5 + (info.isBoss ? 30 : 0) : 0);
    const xp = res.correct * 10 + (res.bestCombo || 0) * 3;
    st.coins += coins;
    st.xp += xp;

    st.stats.total += res.total;
    st.stats.correct += res.correct;
    st.stats.bestCombo = Math.max(st.stats.bestCombo, res.bestCombo || 0);
    const sk = st.stats.bySubject[info.key] || (st.stats.bySubject[info.key] = { n: 0, c: 0 });
    sk.n += res.total; sk.c += res.correct;
    const day = XY.today();
    const dk = st.stats.byDay[day] || (st.stats.byDay[day] = { n: 0, c: 0, sec: 0, levels: 0 });
    dk.n += res.total; dk.c += res.correct; dk.sec += res.timeSec || 0;
    if (res.cleared) dk.levels++;

    XY.store.resetDaily();
    const d = st.daily;
    d.answered += res.total;
    d.correct += res.correct;
    d.bestCombo = Math.max(d.bestCombo, res.bestCombo || 0);
    if (res.cleared) d.levels++;

    (res.wrongs || []).forEach(function (q) { if (!info.reviewMode) E.addWrong(q, info.key, info.g, info.chId); });
    (res.reviews || []).forEach(function (r) {
      E.review(r.k, r.ok);
      if (r.ok) d.reviewed++;
    });

    XY.store.touchStreak();
    XY.store.save();
    const newAch = E.checkAch({ info: info, res: res, stars: stars });
    return { stars: stars, coins: coins, xp: xp, acc: acc, prevStars: prev ? prev.stars : 0, newAch: newAch };
  };

  E.checkAch = function (ctx) {
    const st = XY.store.state, got = [];
    const has = function (id) { return st.ach[id]; };
    const give = function (id) { if (!has(id)) { st.ach[id] = Date.now(); got.push(id); } };
    const res = ctx.res;
    if (res.cleared) give('first');
    if ((res.bestCombo || 0) >= 10) give('combo10');
    if ((res.bestCombo || 0) >= 25) give('combo25');
    if (st.stats.correct >= 100) give('q100');
    if (st.stats.correct >= 500) give('q500');
    if (res.cleared && res.correct === res.total) give('perfect');
    if (res.cleared && ctx.info.isBoss) give('boss');
    if ((st.stats.reviewed || 0) >= 10) give('review10');
    if (st.streak.days >= 3) give('streak3');
    if (st.streak.days >= 7) give('streak7');
    if (XY.store.petInfo().level >= 5) give('pet5');
    if (XY.store.stars() >= 30) give('stars30');
    if (got.length) XY.store.save();
    return got;
  };

  /* ---------- 每日时长提醒 ---------- */
  E.overLimit = function () {
    const lim = XY.store.state.settings.limitMin;
    if (!lim) return false;
    const t = XY.store.todayStat();
    return (t.sec || 0) / 60 >= lim;
  };
  E.todayMinutes = function () { return Math.round((XY.store.todayStat().sec || 0) / 60); };
})();
