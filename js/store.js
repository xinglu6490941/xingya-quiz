/* 星芽闯关 · 存档（localStorage） */
(function () {
  'use strict';
  const XY = window.XY;
  const KEY_BASE = 'xingya_save_v1';
  let KEY = KEY_BASE;
  const CUSTOM = 'xingya_custom_bank_v1';
  let mem = null, memCustom = null;

  XY.AVATARS = ['🦊', '🐼', '🐯', '🐰', '🐸', '🦄', '🐨', '🐙'];
  XY.PETS = {
    cat: { name: '小猫咪', def: '团团' },
    dragon: { name: '小龙', def: '火火' },
    robot: { name: '机器人', def: '叮当' },
    rabbit: { name: '小兔', def: '糯米' }
  };

  function fresh() {
    return {
      v: 1,
      profile: { name: '小勇士', grade: 1, avatar: 0, createdAt: Date.now() },
      coins: 60,
      xp: 0,
      pet: { type: 'cat', name: '团团', exp: 0 },
      progress: {},
      wrong: {},
      stats: { total: 0, correct: 0, bestCombo: 0, byDay: {}, bySubject: {} },
      ach: {},
      settings: { sound: true, timer: true, speech: true, limitMin: 30, pin: '' },
      daily: { date: '', answered: 0, correct: 0, bestCombo: 0, reviewed: 0, levels: 0, claimed: {}, chest: false },
      streak: { days: 0, last: '' }
    };
  }
  function merge(base, obj) {
    Object.keys(obj).forEach(function (k) {
      const v = obj[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') merge(base[k], v);
      else base[k] = v;
    });
    return base;
  }
  function readLS(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function writeLS(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { mem = mem || {}; mem[k] = v; } }

  const S = (XY.store = {
    state: fresh(),
    load: function () {
      let raw = readLS(KEY);
      if (!raw && mem) raw = mem[KEY];
      let obj = null;
      if (raw) { try { obj = JSON.parse(raw); } catch (e) { obj = null; } }
      S.state = obj && obj.v === 1 ? merge(fresh(), obj) : fresh();
      S.resetDaily();
      return S.state;
    },
    save: function () {
      S.state.updatedAt = Date.now();
      writeLS(KEY, JSON.stringify(S.state));
      if (XY.sync && XY.sync.push) XY.sync.push();
    },
    setUser: function (uid) {
      KEY = uid ? KEY_BASE + '_' + uid : KEY_BASE;
      S.load();
    },
    reset: function () { S.state = fresh(); S.save(); },
    resetDaily: function () {
      const d = S.state.daily, t = XY.today();
      if (d.date !== t) {
        S.state.daily = { date: t, answered: 0, correct: 0, bestCombo: 0, reviewed: 0, levels: 0, claimed: {}, chest: false };
      }
    },
    touchStreak: function () {
      const s = S.state.streak, t = XY.today();
      if (s.shield == null) s.shield = 1;
      if (s.last === t) return;
      const gap = s.last ? XY.dayDiff(t, s.last) : 0;
      if (!s.last || gap > 2) s.days = 1;
      else if (gap === 2) {
        /* 漏了一天：优先用护盾保住连续记录，避免孩子因为生病/外出而受挫 */
        if (s.shield > 0) { s.shield -= 1; s.days += 1; }
        else s.days = 1;
      } else s.days += 1;
      s.last = t;
      if (s.days % 7 === 0 && s.shield < 2) s.shield += 1;
    },
    levelInfo: function () {
      let level = 1, need = 100, rest = S.state.xp;
      while (rest >= need) { rest -= need; level++; need = 100 + (level - 1) * 50; }
      return { level: level, cur: rest, need: need, pct: Math.round(rest / need * 100) };
    },
    petInfo: function () {
      const e = S.state.pet.exp;
      const lv = Math.min(10, Math.floor(e / 80) + 1);
      const cur = lv >= 10 ? 80 : e - (lv - 1) * 80;
      return { level: lv, cur: cur, need: 80, pct: Math.round(cur / 80 * 100) };
    },
    tasks: function () {
      const d = S.state.daily;
      return [
        { id: 't20', name: '答对 20 题', cur: d.correct, max: 20, coins: 20 },
        { id: 'c8', name: '连对 8 题', cur: d.bestCombo, max: 8, coins: 15 },
        { id: 'r5', name: '复习 5 道错题', cur: d.reviewed, max: 5, coins: 25 }
      ].map(function (t) {
        return { id: t.id, name: t.name, cur: Math.min(t.cur, t.max), max: t.max, coins: t.coins, done: t.cur >= t.max, claimed: !!d.claimed[t.id] };
      });
    },
    todayStat: function () {
      return S.state.stats.byDay[XY.today()] || { n: 0, c: 0, sec: 0, levels: 0 };
    },
    stars: function () {
      let n = 0;
      Object.keys(S.state.progress).forEach(function (k) { n += S.state.progress[k].stars || 0; });
      return n;
    },
    /* ---- 自定义题库（家长导入） ---- */
    customBank: function () {
      let raw = readLS(CUSTOM);
      if (!raw && memCustom) raw = memCustom;
      let o = {};
      if (raw) { try { o = JSON.parse(raw) || {}; } catch (e) { o = {}; } }
      return o;
    },
    addCustom: function (sub, g, rows) {
      const all = S.customBank();
      const k = sub + g;
      all[k] = (all[k] || []).concat(rows);
      const str = JSON.stringify(all);
      memCustom = str;
      writeLS(CUSTOM, str);
    },
    clearCustom: function () { memCustom = '{}'; writeLS(CUSTOM, '{}'); },
    /* ---- 存档码 ---- */
    exportCode: function () {
      return 'XY1:' + b64e(JSON.stringify(S.state));
    },
    importCode: function (code) {
      const m = /^XY1:([\s\S]+)$/.exec(String(code || '').trim());
      if (!m) throw new Error('存档码格式不对');
      const obj = JSON.parse(b64d(m[1]));
      if (!obj || obj.v !== 1) throw new Error('存档版本不兼容');
      S.state = merge(fresh(), obj);
      S.resetDaily();
      S.save();
    }
  });

  function b64e(s) { return window.btoa(unescape(encodeURIComponent(s))); }
  function b64d(s) { return decodeURIComponent(escape(window.atob(s))); }
})();
