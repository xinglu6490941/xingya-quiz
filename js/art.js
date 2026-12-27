/* 星芽闯关 · 角色与怪兽（纯 SVG 绘制，无图片文件） */
(function () {
  'use strict';
  const XY = window.XY;
  const PAL = [
    ['#FF8A3D', '#FFD9B8'], ['#4D9DE0', '#C7E4FF'], ['#9B6BFF', '#E0D0FF'],
    ['#2FBF71', '#C6F2DB'], ['#FF5A8A', '#FFD3E1'], ['#FFB020', '#FFEDBF']
  ];
  const NAMES = ['糊涂怪', '计算怪', '马虎怪', '拖延怪', '粗心怪', '迷糊怪', '捣蛋怪', '作业怪'];
  const PETC = {
    cat: ['#FFB03B', '#FFE9C9'], dragon: ['#35C28B', '#CFF6E6'],
    robot: ['#6C8CFF', '#DCE5FF'], rabbit: ['#FF8FB1', '#FFE3EC']
  };

  function eyes(n, mood) {
    const pos = n === 1 ? [[100, 80]] : n === 2 ? [[78, 80], [122, 80]] : [[70, 74], [100, 68], [130, 74]];
    return pos.map(function (p) {
      if (mood === 'hit') {
        return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="15" fill="#fff"/>' +
          '<path d="M' + (p[0] - 7) + ' ' + (p[1] - 5) + ' l14 10 M' + (p[0] + 7) + ' ' + (p[1] - 5) + ' l-14 10" stroke="#2B2A33" stroke-width="4" stroke-linecap="round"/>';
      }
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="15" fill="#fff"/>' +
        '<circle cx="' + (p[0] + 3) + '" cy="' + (p[1] + 2) + '" r="7" fill="#2B2A33"/>';
    }).join('');
  }
  function mouth(mood) {
    if (mood === 'hit') return '<ellipse cx="100" cy="140" rx="16" ry="12" fill="#7A1F2B"/>';
    if (mood === 'ko') return '<path d="M80 142 Q100 130 120 142" stroke="#2B2A33" stroke-width="5" fill="none" stroke-linecap="round"/>';
    return '<path d="M78 132 Q100 154 122 132" stroke="#2B2A33" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M86 138 l5 9 l5 -9 Z M104 138 l5 9 l5 -9 Z" fill="#fff"/>';
  }

  function petFace(ey, ny, mood) {
    const e = mood === 'happy'
      ? '<path d="M66 ' + (ey + 4) + ' Q76 ' + (ey - 9) + ' 86 ' + (ey + 4) + '" stroke="#2B2A33" stroke-width="5" fill="none" stroke-linecap="round"/>' +
        '<path d="M114 ' + (ey + 4) + ' Q124 ' + (ey - 9) + ' 134 ' + (ey + 4) + '" stroke="#2B2A33" stroke-width="5" fill="none" stroke-linecap="round"/>'
      : '<circle cx="76" cy="' + ey + '" r="10" fill="#2B2A33"/><circle cx="124" cy="' + ey + '" r="10" fill="#2B2A33"/>' +
        '<circle cx="79" cy="' + (ey - 3) + '" r="3.5" fill="#fff"/><circle cx="127" cy="' + (ey - 3) + '" r="3.5" fill="#fff"/>';
    return e +
      '<path d="M94 ' + ny + ' h12 l-6 8 Z" fill="#FF6B81"/>' +
      '<path d="M88 ' + (ny + 12) + ' Q100 ' + (ny + 22) + ' 112 ' + (ny + 12) + '" stroke="#2B2A33" stroke-width="3.5" fill="none" stroke-linecap="round"/>';
  }

  const BODIES = {
    cat: function (C, mood) {
      return '<path d="M52 68 L40 28 L80 50 Z" fill="' + C[0] + '"/><path d="M148 68 L160 28 L120 50 Z" fill="' + C[0] + '"/>' +
        '<ellipse cx="100" cy="110" rx="64" ry="56" fill="' + C[0] + '"/>' +
        '<ellipse cx="100" cy="130" rx="36" ry="27" fill="' + C[1] + '"/>' + petFace(100, 114, mood) +
        '<path d="M50 114 h-22 M50 126 h-22 M150 114 h22 M150 126 h22" stroke="#8A6A3A" stroke-width="3" stroke-linecap="round"/>';
    },
    rabbit: function (C, mood) {
      return '<ellipse cx="74" cy="42" rx="14" ry="34" fill="' + C[0] + '"/><ellipse cx="126" cy="42" rx="14" ry="34" fill="' + C[0] + '"/>' +
        '<ellipse cx="74" cy="44" rx="7" ry="24" fill="' + C[1] + '"/><ellipse cx="126" cy="44" rx="7" ry="24" fill="' + C[1] + '"/>' +
        '<ellipse cx="100" cy="116" rx="62" ry="54" fill="' + C[0] + '"/>' +
        '<circle cx="62" cy="128" r="10" fill="#FFB3C7" opacity=".7"/><circle cx="138" cy="128" r="10" fill="#FFB3C7" opacity=".7"/>' +
        petFace(104, 118, mood);
    },
    dragon: function (C, mood) {
      return '<path d="M60 56 L48 20 L78 44 Z" fill="#FFC53D"/><path d="M140 56 L152 20 L122 44 Z" fill="#FFC53D"/>' +
        '<path d="M100 40 l-8 -20 l8 8 l8 -8 Z" fill="' + C[0] + '"/>' +
        '<ellipse cx="100" cy="112" rx="64" ry="56" fill="' + C[0] + '"/>' +
        '<ellipse cx="100" cy="138" rx="40" ry="26" fill="' + C[1] + '"/>' +
        '<circle cx="88" cy="134" r="3.5" fill="#2B2A33"/><circle cx="112" cy="134" r="3.5" fill="#2B2A33"/>' +
        petFace(96, 118, mood);
    },
    robot: function (C, mood) {
      return '<path d="M100 44 v-22" stroke="' + C[0] + '" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="18" r="9" fill="#FFC53D"/>' +
        '<rect x="38" y="46" width="124" height="112" rx="28" fill="' + C[0] + '"/>' +
        '<rect x="52" y="60" width="96" height="58" rx="18" fill="#fff"/>' +
        (mood === 'happy'
          ? '<path d="M70 92 Q80 78 90 92 M110 92 Q120 78 130 92" stroke="#2B2A33" stroke-width="5" fill="none" stroke-linecap="round"/>'
          : '<circle cx="78" cy="88" r="10" fill="#2B2A33"/><circle cx="122" cy="88" r="10" fill="#2B2A33"/>') +
        '<rect x="70" y="130" width="60" height="16" rx="8" fill="' + C[1] + '"/>' +
        '<path d="M82 130 v16 M94 130 v16 M106 130 v16 M118 130 v16" stroke="#2B2A33" stroke-width="2.5"/>';
    }
  };

  XY.art = {
    monster: function (seed, mood, size) {
      const i = Math.abs(seed) % PAL.length, c = PAL[i];
      const n = [1, 2, 2, 3][Math.abs(seed) % 4];
      const horns = Math.abs(seed) % 2 === 0
        ? '<path d="M62 36 l10 -26 l14 22 Z M138 36 l-10 -26 l-14 22 Z" fill="' + c[0] + '"/>'
        : '<path d="M100 24 v-18" stroke="' + c[0] + '" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="8" r="8" fill="#FFC53D"/>';
      const s = size || 150;
      return '<svg viewBox="0 0 200 200" width="' + s + '" height="' + s + '" aria-hidden="true">' +
        '<ellipse cx="100" cy="188" rx="62" ry="9" fill="rgba(0,0,0,.12)"/>' + horns +
        '<path d="M32 118 C22 62 62 22 100 22 C138 22 178 62 168 118 C164 162 136 184 100 184 C64 184 36 162 32 118 Z" fill="' + c[0] + '"/>' +
        '<ellipse cx="100" cy="142" rx="46" ry="32" fill="' + c[1] + '" opacity=".8"/>' +
        eyes(n, mood) + mouth(mood) + '</svg>';
    },
    monsterName: function (seed) { return NAMES[Math.abs(seed) % NAMES.length]; },
    pet: function (type, level, mood, size) {
      const C = PETC[type] || PETC.cat;
      const body = (BODIES[type] || BODIES.cat)(C, mood || 'idle');
      let extra = '';
      if (level >= 3) extra += '<path d="M44 152 Q100 178 156 152 l0 15 Q100 194 44 167 Z" fill="#FF5A8A"/>';
      if (level >= 5) extra += '<path d="M70 46 l9 -24 l21 16 l21 -16 l9 24 Z" fill="#FFC53D" stroke="#E0A100" stroke-width="2.5" stroke-linejoin="round"/>';
      if (level >= 8) extra += '<text x="148" y="52" font-size="28">✨</text>';
      const s = size || 120;
      return '<svg viewBox="0 0 200 200" width="' + s + '" height="' + s + '" aria-hidden="true">' +
        '<ellipse cx="100" cy="190" rx="60" ry="8" fill="rgba(0,0,0,.1)"/>' + body + extra + '</svg>';
    }
  };
})();
