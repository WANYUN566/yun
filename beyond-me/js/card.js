/* 專屬探索卡：貼文 1080×1350、限時動態 1080×1920 PNG，全部在瀏覽器內繪製。 */
window.BM_CARD = (() => {
  const D = window.BM_DATA, W = 1080;
  const INK = '#4B4158', GOLD = '#C4A263', FONT = '"YunStory", "Noto Serif TC", "Songti TC", "PMingLiU", serif';

  const BOLD = '"YunStoryBold", ' + FONT;   // 小字用較粗的字重，縮圖後仍看得清楚

  const loadScript = src => new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = src; s.onload = ok; s.onerror = no; document.head.append(s);
  });
  const loadImage = src => new Promise((ok, no) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src;
  });

  // 直接雙擊 index.html 開啟時（file://），瀏覽器禁止 Canvas 匯出本機圖片，
  // 因此只有這種情況會改用內嵌版插畫。部署到網站後不會載入這個檔案。
  async function art(code) {
    if (location.protocol === 'file:') {
      if (!window.BM_LOCAL_ART) await loadScript('js/local-preview-art.js');
      return loadImage(window.BM_LOCAL_ART[code]);
    }
    return loadImage(D.roles[code].image);
  }

  const siteLabel = () => {
    try { const u = new URL(window.BM_CONFIG.siteUrl); return /^https?:$/.test(u.protocol) ? decodeURI(u.host + u.pathname).replace(/\/$/, '') : ''; }
    catch { return ''; }
  };

  function arch(c, x, y, w, h) {
    const rise = w * .2;   // 弧度較平，角落的蝴蝶與月亮才不會被裁掉
    c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + rise);
    c.ellipse(x + w / 2, y + rise, w / 2, rise, 0, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath();
  }
  function star(c, x, y, r, color) {
    c.fillStyle = color; c.beginPath(); c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * .12, y - r * .12, x + r, y);
    c.quadraticCurveTo(x + r * .12, y + r * .12, x, y + r);
    c.quadraticCurveTo(x - r * .12, y + r * .12, x - r, y);
    c.quadraticCurveTo(x - r * .12, y - r * .12, x, y - r); c.fill();
  }
  function icon(c, code, x, y, size, color, lw) {
    c.save(); c.translate(x - size / 2, y - size / 2); c.scale(size / 48, size / 48);
    c.strokeStyle = color; c.lineWidth = lw; c.lineCap = c.lineJoin = 'round';
    c.stroke(new Path2D(D.icons[code])); c.restore();
  }
  // 字太長時自動縮小，確保不會超出卡片
  function fit(c, text, size, max, font) {
    do { c.font = `${size}px ${font}`; if (c.measureText(text).width <= max) break; size--; } while (size > 16);
  }
  const say = (c, text, x, y, size, color, max, font = FONT) => { fit(c, text, size, max, font); c.fillStyle = color; c.fillText(text, x, y); };

  // 新年短句：過了 config.js 設定的日期就不再顯示
  function wish(code) {
    const n = new Date(), p = v => String(v).padStart(2, '0');
    const today = `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
    return today <= (window.BM_CONFIG.newYearUntil || '') ? D.extras[code].wish : '';
  }

  // 兩種版型的位置與字級。story 的重要內容避開上方 250px 與下方 300px，
  // 才不會被限時動態的介面蓋住。[y, 字級]
  const LAYOUT = {
    post: { h: 1350, title: [112, 36], art: [170, 150, 740, 700], name: [994, 84], en: [1041, 34], line: [1102, 36], traits: [1160, 36], second: [1218, 34], url: [1268, 28] },
    postWish: { h: 1350, title: [112, 36], art: [170, 150, 740, 640], name: [928, 80], en: [972, 32], line: [1030, 35], traits: [1085, 35], wish: [1157, 40], second: [1221, 33], url: [1270, 28] },
    story: { h: 1920, title: [300, 42], art: [140, 344, 800, 740], name: [1240, 98], en: [1298, 40], line: [1378, 40], traits: [1452, 42], second: [1536, 40], url: [1604, 33] },
    storyWish: { h: 1920, title: [300, 42], art: [140, 344, 800, 680], name: [1176, 96], en: [1232, 39], line: [1310, 40], traits: [1382, 42], wish: [1476, 48], second: [1554, 40], url: [1616, 33] }
  };

  async function draw(primary, secondary, format) {
    const R = D.roles[primary], S = D.roles[secondary], url = siteLabel(), year = wish(primary);
    const T = LAYOUT[format + (year ? 'Wish' : '')], H = T.h, story = format === 'story';
    const words = 'Yun端｜另一個我 Beyond Me次要角色　' + R.name + R.en + R.line + R.traits.join('') + S.name + url + year;
    try { await Promise.all(['YunStory', 'YunStoryBold'].map(f => document.fonts.load(`40px "${f}"`, words))); } catch { /* 改用系統字型 */ }
    let img = null;
    try { img = await art(primary); } catch { /* 缺圖時以角色圖示代替 */ }

    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.imageSmoothingQuality = 'high';

    // 底色：角色色暈染到奶油白
    const [x, y, w, h] = T.art, fade = y + h + 80;
    c.fillStyle = '#FBF6ED'; c.fillRect(0, 0, W, H);
    let g = c.createLinearGradient(0, 0, 0, fade);
    g.addColorStop(0, R.colors[0]); g.addColorStop(.55, R.tint); g.addColorStop(1, 'rgba(251,246,237,0)');
    c.globalAlpha = .72; c.fillStyle = g; c.fillRect(0, 0, W, fade);
    if (story) {
      g = c.createLinearGradient(0, 1560, 0, H);
      g.addColorStop(0, 'rgba(251,246,237,0)'); g.addColorStop(1, R.tint);
      c.fillStyle = g; c.fillRect(0, 1560, W, H - 1560);
    }
    c.globalAlpha = 1;

    // 雙線金框與四角星光
    c.strokeStyle = GOLD; c.lineWidth = 3; c.beginPath(); c.roundRect(30, 30, W - 60, H - 60, 26); c.stroke();
    c.lineWidth = 1.2; c.beginPath(); c.roundRect(42, 42, W - 84, H - 84, 18); c.stroke();
    for (const [sx, sy] of [[84, 84], [W - 84, 84], [84, H - 84], [W - 84, H - 84]]) star(c, sx, sy, 20, GOLD);
    if (story) {
      icon(c, primary, W / 2, 178, 96, R.deep, 1.3);
      icon(c, secondary, W / 2, 1722, 110, R.deep, 1.1);
      for (const [sx, sy, r] of [[300, 170, 15], [780, 170, 15], [210, 1700, 13], [340, 1760, 20], [740, 1760, 20], [870, 1700, 13]]) star(c, sx, sy, r, GOLD);
    }

    say(c, 'Yun端｜另一個我 Beyond Me', W / 2, ...T.title, INK, 800);

    // 拱窗插畫：等比裁切，不拉伸
    c.save(); arch(c, x, y, w, h); c.clip();
    if (img) {
      const k = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k;
      c.drawImage(img, x + (w - iw) / 2, y - (ih - h) * R.focusY, iw, ih);
    } else {
      c.fillStyle = R.tint; c.fillRect(x, y, w, h); icon(c, primary, W / 2, y + h / 2, 300, R.deep, 1.2);
    }
    c.restore();
    c.strokeStyle = GOLD; c.lineWidth = 5; arch(c, x, y, w, h); c.stroke();
    c.lineWidth = 1.5; arch(c, x - 13, y - 13, w + 26, h + 26); c.stroke();

    // 窗台上的角色象徵
    c.fillStyle = '#FBF6ED'; c.beginPath(); c.arc(W / 2, y + h, 52, 0, 7); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
    icon(c, primary, W / 2, y + h, 62, R.deep, 1.9);

    const dy = url ? 0 : 22;   // 沒有網址時，文字整體略往下置中
    const put = (text, [ty, size], color, max, font) => say(c, text, W / 2, ty + dy, size, color, max, font);
    put(R.name, T.name, R.deep, 860);
    put(R.en, T.en, INK, 800);
    put(R.line, T.line, INK, 900);

    // 三個核心特質：以星光相隔
    const [ty, ts] = T.traits;
    c.font = `${ts}px ${FONT}`;
    const gap = 84, ws = R.traits.map(t => c.measureText(t).width);
    let tx = W / 2 - (ws.reduce((m, n) => m + n, 0) + gap * 2) / 2;
    c.textAlign = 'left';
    R.traits.forEach((t, i) => {
      c.fillStyle = R.deep; c.fillText(t, tx, ty + dy); tx += ws[i];
      if (i < 2) star(c, tx + gap / 2, ty - 12 + dy, 11, GOLD); tx += gap;
    });
    c.textAlign = 'center';

    if (year) {
      put(year, T.wish, R.deep, 780);
      const half = c.measureText(year).width / 2 + 44, wy = T.wish[0] - 14 + dy;
      star(c, W / 2 - half, wy, 17, GOLD); star(c, W / 2 + half, wy, 17, GOLD);
    }
    put(`次要角色　${S.name}`, T.second, INK, 760, BOLD);
    if (url) say(c, url, W / 2, ...T.url, INK, 820, BOLD);
    return cv;
  }

  async function make(primary, secondary, format = 'post') {
    const cv = await draw(primary, secondary, format);
    const blob = await new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('toBlob')), 'image/png'));
    // data: 網址在 LINE、Instagram 等內建瀏覽器較容易長按儲存
    const dataUrl = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
    return { blob, dataUrl, name: `BeyondMe_${D.roles[primary].name}${format === 'story' ? '_限時動態' : ''}.png` };
  }
  return { make, wish };
})();
