/* 星芽闯关 · 六个年级原创吉祥物（纯 SVG 绘制）
   设计取向参考 2026 流行趋势（圆润、大眼、情绪表达、粉彩 → 潮玩撞色 → 未来感），
   但全部为原创形象，不使用任何现有 IP。 */
(function () {
  'use strict';
  const XY = window.XY;

  function face(ey, ny, mood, dark) {
    const ink = dark || '#2B2A33';
    const e = mood === 'happy'
      ? '<path d="M64 ' + (ey + 4) + ' Q76 ' + (ey - 10) + ' 88 ' + (ey + 4) + '" stroke="' + ink + '" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        '<path d="M112 ' + (ey + 4) + ' Q124 ' + (ey - 10) + ' 136 ' + (ey + 4) + '" stroke="' + ink + '" stroke-width="6" fill="none" stroke-linecap="round"/>'
      : '<circle cx="76" cy="' + ey + '" r="11" fill="' + ink + '"/><circle cx="124" cy="' + ey + '" r="11" fill="' + ink + '"/>' +
        '<circle cx="80" cy="' + (ey - 4) + '" r="4" fill="#fff"/><circle cx="128" cy="' + (ey - 4) + '" r="4" fill="#fff"/>';
    return e +
      '<path d="M93 ' + ny + ' h14 l-7 9 Z" fill="#FF6B81"/>' +
      '<path d="M86 ' + (ny + 13) + ' Q100 ' + (ny + 24) + ' 114 ' + (ny + 13) + '" stroke="' + ink + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
  }

  const M = {
    /* 一年级 · 糯米兔：粉彩、极圆、大眼 */
    bunny: function (mood) {
      return '<ellipse cx="72" cy="46" rx="17" ry="40" fill="#FFD6E6"/><ellipse cx="128" cy="46" rx="17" ry="40" fill="#FFD6E6"/>' +
        '<ellipse cx="72" cy="48" rx="8" ry="26" fill="#FFB3CC"/><ellipse cx="128" cy="48" rx="8" ry="26" fill="#FFB3CC"/>' +
        '<ellipse cx="100" cy="120" rx="72" ry="62" fill="#FFEAF2"/>' +
        '<circle cx="58" cy="132" r="12" fill="#FFB3CC" opacity=".7"/><circle cx="142" cy="132" r="12" fill="#FFB3CC" opacity=".7"/>' +
        face(104, 118, mood);
    },
    /* 二年级 · 布丁熊：暖黄、小围巾 */
    bear: function (mood) {
      return '<circle cx="58" cy="60" r="24" fill="#FFC98A"/><circle cx="142" cy="60" r="24" fill="#FFC98A"/>' +
        '<circle cx="58" cy="60" r="12" fill="#FFE2C0"/><circle cx="142" cy="60" r="12" fill="#FFE2C0"/>' +
        '<ellipse cx="100" cy="114" rx="72" ry="62" fill="#FFC98A"/>' +
        '<ellipse cx="100" cy="136" rx="34" ry="26" fill="#FFE9D2"/>' +
        face(100, 116, mood) +
        '<path d="M40 158 Q100 186 160 158 l0 16 Q100 202 40 174 Z" fill="#FF6B6B"/>' +
        '<path d="M128 168 l16 26 l-14 4 Z" fill="#FF6B6B"/>';
    },
    /* 三年级 · 阿奇狐：探险感、护目镜 */
    fox: function (mood) {
      return '<path d="M46 78 L34 22 L84 54 Z" fill="#FF8A3D"/><path d="M154 78 L166 22 L116 54 Z" fill="#FF8A3D"/>' +
        '<path d="M52 70 L44 38 L74 56 Z" fill="#FFD9B8"/><path d="M148 70 L156 38 L126 56 Z" fill="#FFD9B8"/>' +
        '<ellipse cx="100" cy="118" rx="70" ry="58" fill="#FF8A3D"/>' +
        '<path d="M30 118 Q60 96 100 132 Q140 96 170 118 Q160 172 100 176 Q40 172 30 118 Z" fill="#FFF3E6"/>' +
        '<rect x="52" y="64" width="96" height="26" rx="13" fill="#4D9DE0"/>' +
        '<circle cx="74" cy="77" r="10" fill="#BFE4FF"/><circle cx="126" cy="77" r="10" fill="#BFE4FF"/>' +
        face(106, 124, mood);
    },
    /* 四年级 · 小铁：机甲、几何 */
    robot: function (mood) {
      return '<path d="M100 46 v-24" stroke="#7C8CFF" stroke-width="7" stroke-linecap="round"/>' +
        '<circle cx="100" cy="16" r="11" fill="#FFC53D"/>' +
        '<rect x="34" y="46" width="132" height="116" rx="30" fill="#7C8CFF"/>' +
        '<rect x="50" y="62" width="100" height="60" rx="20" fill="#EEF1FF"/>' +
        (mood === 'happy'
          ? '<path d="M68 94 Q78 80 88 94 M112 94 Q122 80 132 94" stroke="#2B2A33" stroke-width="6" fill="none" stroke-linecap="round"/>'
          : '<circle cx="76" cy="92" r="11" fill="#2B2A33"/><circle cx="124" cy="92" r="11" fill="#2B2A33"/>' +
            '<circle cx="80" cy="88" r="4" fill="#fff"/><circle cx="128" cy="88" r="4" fill="#fff"/>') +
        '<rect x="70" y="134" width="60" height="16" rx="8" fill="#DDE3FF"/>' +
        '<path d="M82 134 v16 M94 134 v16 M106 134 v16 M118 134 v16" stroke="#2B2A33" stroke-width="3"/>' +
        '<rect x="20" y="84" width="14" height="40" rx="7" fill="#5A6BE0"/><rect x="166" y="84" width="14" height="40" rx="7" fill="#5A6BE0"/>';
    },
    /* 五年级 · 潮潮猫：潮玩感、撞色、耳机 */
    cat: function (mood) {
      return '<path d="M44 74 L36 26 L86 52 Z" fill="#1F2030"/><path d="M156 74 L164 26 L114 52 Z" fill="#1F2030"/>' +
        '<ellipse cx="100" cy="116" rx="72" ry="60" fill="#1F2030"/>' +
        '<path d="M52 96 Q100 70 148 96 Q150 140 100 150 Q50 140 52 96 Z" fill="#FFE8C2"/>' +
        '<path d="M28 104 Q28 56 100 56 Q172 56 172 104" stroke="#FF4D8D" stroke-width="12" fill="none" stroke-linecap="round"/>' +
        '<rect x="14" y="92" width="26" height="44" rx="12" fill="#FF4D8D"/><rect x="160" y="92" width="26" height="44" rx="12" fill="#FF4D8D"/>' +
        face(104, 120, mood, '#1F2030') +
        '<path d="M150 150 l8 16 l18 2 l-13 12 l3 18 l-16 -9 l-16 9 l3 -18 l-13 -12 l18 -2 Z" fill="#FFC53D"/>';
    },
    /* 六年级 · 霓：未来感、渐变、护目镜 */
    cyber: function (mood) {
      return '<defs><linearGradient id="cyg" x1="0" y1="0" x2="1" y2="1">' +
        '<stop offset="0%" stop-color="#7B5CFF"/><stop offset="100%" stop-color="#22D3EE"/></linearGradient></defs>' +
        '<path d="M100 40 l-46 26 l0 66 l46 30 l46 -30 l0 -66 Z" fill="url(#cyg)"/>' +
        '<rect x="48" y="86" width="104" height="36" rx="18" fill="#0E1020"/>' +
        (mood === 'happy'
          ? '<path d="M62 104 Q74 92 86 104 M114 104 Q124 92 138 104" stroke="#22D3EE" stroke-width="5" fill="none" stroke-linecap="round"/>'
          : '<circle cx="74" cy="104" r="8" fill="#22D3EE"/><circle cx="126" cy="104" r="8" fill="#22D3EE"/>') +
        '<path d="M84 140 h32" stroke="#E8EAF2" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M100 40 v-20" stroke="#22D3EE" stroke-width="5" stroke-linecap="round"/><circle cx="100" cy="16" r="8" fill="#FFC53D"/>';
    },
    /* 七年级 · 旺仔：柴犬，青春活力 */
    dog: function (mood) {
      return '<path d="M44 78 L36 30 L82 52 Z" fill="#E89B4C"/><path d="M156 78 L164 30 L118 52 Z" fill="#E89B4C"/>' +
        '<path d="M52 68 L46 44 L72 56 Z" fill="#FFF1DC"/><path d="M148 68 L154 44 L128 56 Z" fill="#FFF1DC"/>' +
        '<ellipse cx="100" cy="116" rx="70" ry="60" fill="#E89B4C"/>' +
        '<path d="M32 124 Q60 100 100 128 Q140 100 168 124 Q160 176 100 178 Q40 176 32 124 Z" fill="#FFF6E8"/>' +
        '<circle cx="72" cy="84" r="6" fill="#FFF6E8"/><circle cx="128" cy="84" r="6" fill="#FFF6E8"/>' +
        face(104, 124, mood);
    },
    /* 八年级 · 博士：猫头鹰，理性 */
    owl: function (mood) {
      return '<path d="M40 60 L58 26 L84 52 Z" fill="#7C5CD6"/><path d="M160 60 L142 26 L116 52 Z" fill="#7C5CD6"/>' +
        '<ellipse cx="100" cy="118" rx="70" ry="64" fill="#7C5CD6"/>' +
        '<circle cx="72" cy="104" r="30" fill="#F3EEFF"/><circle cx="128" cy="104" r="30" fill="#F3EEFF"/>' +
        (mood === 'happy'
          ? '<path d="M56 106 Q72 90 88 106 M112 106 Q128 90 144 106" stroke="#2B2A33" stroke-width="6" fill="none" stroke-linecap="round"/>'
          : '<circle cx="72" cy="104" r="14" fill="#2B2A33"/><circle cx="128" cy="104" r="14" fill="#2B2A33"/>' +
            '<circle cx="77" cy="99" r="5" fill="#fff"/><circle cx="133" cy="99" r="5" fill="#fff"/>') +
        '<path d="M92 126 h16 l-8 14 Z" fill="#FFB03B"/>' +
        '<path d="M60 152 Q100 172 140 152" stroke="#F3EEFF" stroke-width="6" fill="none" stroke-linecap="round"/>';
    },
    /* 九年级 · 闪电：猎豹，冲刺 */
    cheetah: function (mood) {
      return '<circle cx="58" cy="58" r="20" fill="#F2B63C"/><circle cx="142" cy="58" r="20" fill="#F2B63C"/>' +
        '<ellipse cx="100" cy="116" rx="70" ry="60" fill="#F2B63C"/>' +
        '<circle cx="52" cy="100" r="5" fill="#B5791A"/><circle cx="148" cy="100" r="5" fill="#B5791A"/>' +
        '<circle cx="64" cy="76" r="4" fill="#B5791A"/><circle cx="136" cy="76" r="4" fill="#B5791A"/>' +
        '<path d="M32 128 Q60 106 100 134 Q140 106 168 128 Q158 178 100 180 Q42 178 32 128 Z" fill="#FFF4DC"/>' +
        '<path d="M70 96 l-6 22 M130 96 l6 22" stroke="#2B2A33" stroke-width="4" stroke-linecap="round"/>' +
        face(108, 128, mood);
    },
    /* 高一 · 深蓝：鲸鱼，星空 */
    whale: function (mood) {
      return '<path d="M100 52 q-8 -18 -26 -22 M100 52 q8 -18 26 -22" stroke="#7CC8FF" stroke-width="6" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="100" cy="124" rx="76" ry="56" fill="#2F6BDB"/>' +
        '<path d="M24 134 Q60 168 100 166 Q140 168 176 134 Q160 182 100 182 Q40 182 24 134 Z" fill="#EAF3FF"/>' +
        '<path d="M168 110 q26 -18 34 4 q-18 12 -34 -4 Z" fill="#2F6BDB"/>' +
        (mood === 'happy'
          ? '<path d="M66 116 Q76 104 86 116 M114 116 Q124 104 134 116" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>'
          : '<circle cx="76" cy="114" r="10" fill="#fff"/><circle cx="124" cy="114" r="10" fill="#fff"/>' +
            '<circle cx="78" cy="112" r="5" fill="#1B2A4A"/><circle cx="126" cy="112" r="5" fill="#1B2A4A"/>') +
        '<path d="M88 140 Q100 152 112 140" stroke="#1B2A4A" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<circle cx="60" cy="96" r="5" fill="#FFC53D"/><circle cx="140" cy="96" r="5" fill="#FFC53D"/>';
    },
    /* 高二 · 苍：狼，竞技 */
    wolf: function (mood) {
      return '<path d="M40 82 L30 22 L84 52 Z" fill="#4A5A78"/><path d="M160 82 L170 22 L116 52 Z" fill="#4A5A78"/>' +
        '<path d="M48 70 L42 40 L72 56 Z" fill="#C9D6EA"/><path d="M152 70 L158 40 L128 56 Z" fill="#C9D6EA"/>' +
        '<path d="M100 50 L168 96 Q160 168 100 184 Q40 168 32 96 Z" fill="#5A6C8C"/>' +
        '<path d="M100 120 L140 128 Q128 176 100 184 Q72 176 60 128 Z" fill="#DCE6F5"/>' +
        face(102, 128, mood);
    },
    /* 高三 · 焰：龙，巅峰 */
    dragon: function (mood) {
      return '<path d="M56 58 L44 18 L80 46 Z" fill="#D4A017"/><path d="M144 58 L156 18 L120 46 Z" fill="#D4A017"/>' +
        '<path d="M100 44 l-10 -24 l10 10 l10 -10 Z" fill="#E04A2F"/>' +
        '<ellipse cx="100" cy="114" rx="68" ry="58" fill="#1E2028"/>' +
        '<path d="M40 132 Q70 112 100 140 Q130 112 160 132 Q152 178 100 182 Q48 178 40 132 Z" fill="#F2C14E"/>' +
        '<path d="M78 120 h8 M114 120 h8" stroke="#1E2028" stroke-width="4" stroke-linecap="round"/>' +
        face(100, 124, mood, '#1E2028') +
        '<path d="M84 168 q16 14 32 0" stroke="#E04A2F" stroke-width="6" fill="none" stroke-linecap="round"/>';
    }
  };

  XY.art.mascot = function (key, mood, size, extra) {
    const s = size || 120;
    const body = (M[key] || M.bunny)(mood || 'idle');
    return '<svg class="mascot" viewBox="0 0 200 200" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<ellipse cx="100" cy="190" rx="58" ry="8" fill="rgba(0,0,0,.12)"/>' + body + (extra || '') + '</svg>';
  };

  /* 年级伙伴：吉祥物 + 等级解锁的装饰 */
  XY.art.companion = function (level, mood, size, grade) {
    const t = XY.theme.of(grade);
    let extra = '';
    if (level >= 3) extra += '<path d="M44 158 Q100 184 156 158 l0 14 Q100 198 44 172 Z" fill="#FF5A8A"/>';
    if (level >= 5) extra += '<path d="M70 44 l9 -24 l21 16 l21 -16 l9 24 Z" fill="#FFC53D" stroke="#E0A100" stroke-width="2.5" stroke-linejoin="round"/>';
    if (level >= 8) extra += '<text x="148" y="52" font-size="28">✨</text>';
    return XY.art.mascot(t.mascot, mood, size, extra);
  };
})();
