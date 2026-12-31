/* 畫面流程與互動 */
(() => {
  const D = window.BM_DATA, E = window.BM_ENGINE, C = window.BM_CONFIG;
  const KEY = 'beyond-me-v1', $ = s => document.querySelector(s);
  const home = $('#home'), stage = $('#stage');
  const numerals = ['一', '二', '三', '四'];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 流程：home → c0 q0 q1 q2 → c1 q3 … q11 → reveal → result
  const steps = ['home'];
  D.questions.forEach((_, i) => { if (i % 3 === 0) steps.push('c' + i / 3); steps.push('q' + i); });
  steps.push('reveal', 'result');

  let answers = Array(12).fill(null), step = 'home', card = null, renderId = 0;

  /* ── 暫存（僅限本分頁） ── */
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ answers, step })); } catch { /* 無痕模式可能停用 */ } };
  const wipe = () => { try { sessionStorage.removeItem(KEY); } catch { /* 同上 */ } };
  function restore() {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY));
      if (!Array.isArray(s?.answers) || s.answers.length !== 12) return;
      answers = s.answers.map(a => Number.isInteger(a) && a >= 0 && a < 4 ? a : null);
      step = allowed(s.step);
    } catch { /* 沒有或壞掉的暫存就從頭開始 */ }
  }

  const firstOpen = () => { const i = answers.indexOf(null); return i < 0 ? 12 : i; };
  // 不能跳過還沒回答的題目
  function allowed(s) {
    if (!steps.includes(s)) return 'home';
    const need = s === 'home' ? 0 : s[0] === 'c' ? s[1] * 3 : s[0] === 'q' ? +s.slice(1) : 12;
    return need <= firstOpen() ? s : 'home';
  }

  function go(to, push = true) {
    step = allowed(to);
    save();
    if (push) try { history.pushState({ step }, ''); } catch { /* 部分環境不支援 */ }
    render();
  }
  addEventListener('popstate', e => go(e.state?.step || 'home', false));

  /* ── 小工具 ── */
  const icon = (id, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 48 48" aria-hidden="true"><path d="${D.icons[id]}"/></svg>`;
  const siteUrl = () => /^https?:\/\//.test(C.siteUrl || '') ? C.siteUrl : '';
  const lineUrl = () => /^https:\/\//.test(C.lineUrl || '') ? C.lineUrl : '';
  const fullButton = () => { const b = C.fullButton || {}; return { text: b.text || '前往完整版', url: /^https:\/\//.test(b.url || '') ? b.url : '' }; };
  // 裝飾用循環動畫（空 alt），減少動態時自動改用靜態圖
  const moving = (name, cls, img = '') => { const m = D.motion[name]; return `
    <picture class="${cls}"><source media="(prefers-reduced-motion: reduce)" srcset="${m.poster}"><source srcset="${m.loop}" type="image/webp">
    <img class="${img}" src="${m.gif}" width="352" height="352" alt=""></picture>`; };
  const preload = src => { new Image().src = src; };

  function render() {
    renderId++;
    const isHome = step === 'home';
    home.hidden = !isHome; stage.hidden = isHome;
    home.classList.remove('entering');
    stage.className = 'stage';
    if (isHome) { document.body.dataset.time = 'dawn'; renderHome(); }
    else if (step[0] === 'c') renderChapter(+step[1]);
    else if (step[0] === 'q') renderQuestion(+step.slice(1));
    else if (step === 'reveal') renderReveal();
    else renderResult();
    dispatchEvent(new CustomEvent('bm:step', { detail: step }));   // 音樂會依頁面換歌
    scrollTo(0, 0);
    const h = stage.querySelector('h1');
    if (!isHome && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  /* ── 首頁 ── */
  function renderHome() {
    const n = firstOpen(), box = $('#home-actions');
    box.innerHTML = n === 0
      ? '<button class="btn" id="start" type="button">開啟探索之旅</button>'
      : `<button class="btn" id="resume" type="button">${n === 12 ? '回到我的結果' : '繼續上次的旅程'}</button><button class="btn quiet" id="again" type="button">重新開始</button>`;
    $('#start')?.addEventListener('click', enter);
    $('#resume')?.addEventListener('click', () => go(n === 12 ? 'reveal' : 'q' + n));
    $('#again')?.addEventListener('click', () => { clear(); enter(); });
  }
  function enter() {
    if (reduced()) return go('c0');
    if (home.classList.contains('entering')) return;
    home.classList.add('entering');           // 鏡頭往門裡走
    const id = renderId;
    setTimeout(() => { if (id === renderId) go('c0'); }, 900);
  }

  /* ── 章節過場 ── */
  function renderChapter(i) {
    const c = D.chapters[i];
    document.body.dataset.time = c.time;
    if (i === 0) D.questions[0].options.forEach(o => preload(o.image));
    stage.classList.add('chapter');
    stage.innerHTML = `
      <div class="vista-wrap" aria-hidden="true"><div class="vista vista-${i + 1} bm-glow"></div>${i === 0 ? moving('butterfly', 'flutter', 'bm-butterfly') : ''}</div>
      <div class="chapter-text">
        <h1><span class="chapter-no">第${numerals[i]}章</span>${c.name}</h1>
        ${c.story.map(p => `<p>${p}</p>`).join('')}
        <button class="btn" type="button" id="on">${c.button}</button>
      </div>`;
    $('#on').onclick = () => go('q' + i * 3);
  }

  /* ── 題目 ── */
  function thread(qi) {
    const dots = D.questions.map((_, i) =>
      `<i class="${i < qi ? 'past' : i === qi ? 'now' : ''}${i % 3 === 0 && i ? ' turn' : ''}"></i>`).join('');
    return `<div class="thread" role="progressbar" aria-valuemin="1" aria-valuemax="12" aria-valuenow="${qi + 1}" aria-label="探索進度">${dots}</div>`;
  }
  const media = {
    scene: o => `<img src="${o.image}" alt="${o.alt}" width="722" height="541">`,
    card: o => `<img src="${o.image}" alt="${o.alt}" width="559" height="699">`,
    door: o => `<span class="door">${icon(o.icon)}</span>`
  };
  function renderQuestion(qi) {
    const q = D.questions[qi], ci = Math.floor(qi / 3), c = D.chapters[ci];
    document.body.dataset.time = c.time;
    if (qi === 0) D.questions[1].options.forEach(o => preload(o.image));
    if (qi === 11) { preload('assets/card-back.webp'); preload(D.motion.book[reduced() ? 'poster' : 'loop']); }
    stage.classList.add('ask');
    stage.innerHTML = `
      <header class="ask-head">
        <p><span>第${numerals[ci]}章　${c.name}</span><span>第 ${qi + 1} 題，共 12 題</span></p>
        ${thread(qi)}
      </header>
      <h1 id="q-text">${q.text}</h1>
      <div class="options ${q.layout}" role="radiogroup" aria-labelledby="q-text">
        ${q.options.map((o, i) => `
          <label class="option">
            <input type="radio" name="answer" value="${i}" ${answers[qi] === i ? 'checked' : ''}>
            <span class="face bm-option">${media[q.layout]?.(o) || ''}<span class="words">${o.text}</span><span class="mark" aria-hidden="true"></span></span>
          </label>`).join('')}
      </div>
      <nav class="ask-nav" aria-label="題目切換">
        <button class="btn quiet" type="button" id="prev">${qi ? '上一題' : '回首頁'}</button>
        <button class="btn" type="button" id="next" ${answers[qi] === null ? 'disabled' : ''}>${qi === 11 ? '完成旅程' : '下一題'}</button>
      </nav>`;
    stage.querySelectorAll('input').forEach(el => el.addEventListener('change', () => {
      answers[qi] = +el.value; save(); $('#next').disabled = false;
    }));
    $('#prev').onclick = () => go(qi ? 'q' + (qi - 1) : 'home');
    $('#next').onclick = () => {
      if (answers[qi] !== null) go(qi === 11 ? 'reveal' : (qi + 1) % 3 ? 'q' + (qi + 1) : 'c' + (qi + 1) / 3);
    };
  }

  /* ── 揭曉 ── */
  function renderReveal() {
    document.body.dataset.time = 'night';
    const r = E.score(answers), R = D.roles[r.primary];
    stage.classList.add('reveal');
    stage.innerHTML = `
      <h1>另一個你，正在浮現。</h1>
      <div class="flip bm-flip" id="flip" style="--c:${R.tint};--deep:${R.deep}">
        <div class="bm-flip-inner">
          <div class="back bm-flip-back"><img src="assets/card-back.webp" alt="尚未翻開的探索卡，卡背是一本發光的書" width="559" height="1402">${moving('book', 'alive')}</div>
          <div class="front bm-flip-front" aria-hidden="true">
            <img src="${R.image}" alt="" width="559" height="699">
            <div>${icon(r.primary)}<p class="front-name">${R.name}</p><p lang="en">${R.en}</p></div>
          </div>
        </div>
      </div>
      <button class="btn" type="button" id="open">揭曉我的角色</button>
      <p class="sr" role="status" id="told"></p>`;
    const btn = $('#open');
    btn.onclick = () => {
      if (stage.classList.contains('opened')) return go('result');
      stage.classList.add('opened'); $('#flip').classList.add('is-revealed');
      dispatchEvent(new CustomEvent('bm:step', { detail: 'opened' }));   // 音樂在翻牌時換歌
      $('.front').removeAttribute('aria-hidden'); $('.back').setAttribute('aria-hidden', 'true');
      stage.querySelector('h1').textContent = '原來，你也可以是這個樣子。';
      $('#told').textContent = `你的主要角色是${R.name}`;
      btn.textContent = '閱讀我的探索結果';
    };
  }

  /* ── 結果 ── */
  const said = q => `${q.lead}，你選了「${q.text}」。`;
  function renderResult() {
    const a = E.analyze(answers), { P, S } = a;
    const [p1, p2] = a.inPair;
    document.body.dataset.time = 'result';
    stage.classList.add('result');
    stage.style.setProperty('--c0', P.colors[0]);
    stage.style.setProperty('--c1', P.tint);
    stage.style.setProperty('--deep', P.deep);
    const url = siteUrl(), full = fullButton();
    const X = D.extras[a.primary], M = D.roles[X.match], K = D.roles[X.kin], year = window.BM_CARD.wish(a.primary);
    const invite = `我是${P.name}，正在找我的${M.name}，是你嗎？走一趟「另一個我｜人生可能性探索」，看看你會遇見誰。${url ? '\n' + url : ''}`;
    const mate = (R, label, text) => `<div class="mate" style="--deep:${R.deep};--c1:${R.tint}"><img src="${R.image}" alt="" width="559" height="699" loading="lazy"><div><h3><span>${label}</span>${R.name}</h3><p>${text}</p></div></div>`;
    const share = `我在另一個我｜人生可能性探索中，找到了我的主要角色：${P.name}。原來我還有這樣的一面！你會是哪一種角色？${url ? '\n' + url : ''}`;

    stage.innerHTML = `
    <section class="who">
      <div class="window bm-float"><div class="bm-glow"><img src="${P.image}" alt="${P.name}的角色插畫" width="559" height="699"></div></div>
      <div class="who-text bm-fade-in">
        <h1><span class="lead">你的主要角色</span>${P.name}<span class="en" lang="en">${P.en}</span></h1>
        <p class="line">${P.line}</p>
        <ul class="traits" aria-label="核心特質">${P.traits.map(t => `<li>${t}</li>`).join('')}</ul>
        <p class="second" style="--deep:${S.deep}">${icon(a.secondary)}<span>次要角色<b>${S.name}</b><span lang="en">${S.en}</span></span></p>
        ${a.close ? '<p class="close-note">你的兩種探索特質相當接近，讀的時候可以把兩個角色放在一起看。</p>' : ''}
        <a class="btn quiet" href="#keep" id="to-card">先看我的探索卡</a>
      </div>
    </section>

    <section class="read">
      <h2>當${P.name}遇見${S.name}</h2>
      <p>${P.tendency}${p1 ? said(p1) + `這裡看得出你${P.signal}。` : ''}</p>
      <p>${S.name}則替你補上了${S.support}。${p2 ? said(p2) + `這個選擇也透露出，你${S.signal}。` : ''}</p>
      <p class="big">${a.pairText}</p>
      <p>想讓這兩種特質一起動起來，可以這樣試試：${a.pairAction}</p>
    </section>

    <section class="read why">
      <h2>為什麼會得到這個結果</h2>
      <p>12 題之中，你有 ${a.stats[a.primary].hits} 題的選擇帶有${P.name}的傾向，${a.stats[a.secondary].hits} 題帶有${S.name}的傾向。其中關於「你平常會怎麼做」的題目影響最大，其次是你在意的條件與未來的期待，象徵性的選擇影響較小。</p>
      ${a.inWhy.length ? `<p>除了前面提到的，還有這些線索：</p><ul>${a.inWhy.map(q => `<li>${said(q)}<span>偏向${(q.by === 'primary' ? P : S).name}</span></li>`).join('')}</ul>` : ''}
      <p class="note">這只反映你這一次的回答，換個時間再走一趟，也許會遇見不同的自己。</p>
    </section>

    <section class="spread">
      <div class="page">
        <h2>三項潛在優勢</h2><ul class="stars">${P.strengths.map(t => `<li>${t}</li>`).join('')}</ul>
        <h2>可能被忽略的天賦</h2><p><b>${P.talent}</b>${P.talentMore}</p>
        <h2>內在重視的事物</h2><p><b>${P.need}</b>${P.needMore}</p>
      </div>
      <div class="page">
        <h2>可能的盲點</h2><p><b>${P.blind}</b>${P.blindMore}</p>
        <h2>容易感到消耗的情境</h2><p><b>${P.drain}</b>${P.drainMore}</p>
        <h2>值得探索的發展方向</h2><ul class="stars">${P.directions.map(t => `<li>${t}</li>`).join('')}</ul>
      </div>
    </section>

    <section class="act">
      ${icon(a.primary)}
      <div><h2>今天就可以開始的小行動</h2><p>${P.action}</p>${year ? `<h2 class="wish-title">送給你的一句話</h2><p>${year}</p>` : ''}</div>
    </section>

    <section class="mates">
      <h2>你的旅伴</h2>
      <p>如果未境裡可以結伴同行，這兩種旅人也許會和你走得特別順。</p>
      <div class="mate-list">${mate(M, '和你互補', X.matchText)}${mate(K, '容易懂你', X.kinText)}</div>
      ${X.match === a.secondary ? `<p>巧的是，${M.name}也是你的次要角色。這份互補，你自己身上可能就有一點。</p>` : ''}
      <button class="btn quiet" type="button" id="invite">複製邀請，找我的${M.name}</button>
      <p class="note" id="invite-note" role="status"></p>
    </section>

    <section class="keep" id="keep">
      <div class="keep-card" id="slot"></div>
      <div class="keep-text">
        <h2>把這一頁收進口袋</h2>
        <p>這是你的專屬探索卡，只有角色與特質，不會出現你的答案。</p>
        <fieldset class="formats"><legend class="sr">探索卡尺寸</legend>
          <label><input type="radio" name="format" value="post" checked><span>貼文</span></label>
          <label><input type="radio" name="format" value="story"><span>限時動態</span></label>
        </fieldset>
        <div class="actions" id="card-actions" hidden>
          <button class="btn" type="button" id="download">下載探索卡</button>
          <button class="btn quiet" type="button" id="native" hidden>分享給朋友</button>
        </div>
        <p class="note" id="card-note" role="status"></p>
        <blockquote id="share-text"></blockquote>
        <button class="btn quiet" type="button" id="copy">複製分享文字</button>
        <p class="note" id="copy-note" role="status"></p>
      </div>
    </section>

    <section class="next">
      <h2>未境的下一站：${X.region}</h2>
      <p>那裡${D.regions[X.region]}。出發之前，先把這個問題帶在身上：</p>
      <p class="ask-you">${X.ask}</p>
      <div class="full">
        <h3>完整版可以知道什麼</h3>
        <ul>${Object.entries(D.learn).sort((x, y) => (y[0] === X.region) - (x[0] === X.region)).map(([k, v]) => `<li${k === X.region ? ' class="yours"' : ''}><b>${k}</b>${v}</li>`).join('')}</ul>
        ${full.url ? '<a class="btn" id="full" target="_blank" rel="noopener noreferrer"></a>' : '<button class="btn" id="full" type="button"></button>'}
        <p class="soon" id="full-note" role="status"></p>
        <a class="btn quiet" id="line" target="_blank" rel="noopener noreferrer" hidden>加入 Yun端 LINE</a>
      </div>
    </section>

    <section class="ending">
      ${moving('butterfly', 'flutter', 'bm-butterfly')}
      <p class="big">你所找到的不是一個固定的人格，而是此刻的你，值得繼續探索的一種可能。旅程結束了，但你的人生之書仍在等待你親手寫下下一頁。</p>
      <button class="btn quiet" type="button" id="restart">重新探索</button>
      <p class="fine">${$('#disclaimer').textContent}</p>
      <div class="foot">
        <p>Yun端｜把生活中的小麻煩，變成簡單好用的小工具。</p>
        ${lineUrl() ? '<a class="btn quiet" id="foot-line" target="_blank" rel="noopener noreferrer">官方 LINE：Yun端</a>' : ''}
      </div>
    </section>`;

    if (lineUrl()) $('#foot-line').href = lineUrl();
    $('#full').textContent = full.text;
    if (full.url) $('#full').href = full.url;
    else $('#full').onclick = () => {
      const line = lineUrl();
      $('#full-note').textContent = line ? '完整版還在製作中。加入 Yun端 LINE，開放時通知你。' : '完整版還在製作中，先把你的探索卡收好，之後再回來看看。';
      $('#line').hidden = !line;
      if (line) $('#line').href = line;
    };
    $('#share-text').textContent = share;
    $('#to-card').onclick = e => { e.preventDefault(); $('#keep').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }); };
    $('#restart').onclick = () => $('#restart-dialog').showModal();
    $('#copy').onclick = () => copy(share, '#copy-note', '已複製分享文字');
    $('#invite').onclick = () => copy(invite, '#invite-note', '已複製邀請，可以貼給你想到的那個人');
    cards = {};
    stage.querySelectorAll('[name=format]').forEach(el => el.addEventListener('change', () => showCard(a, share, el.value)));
    showCard(a, share, 'post');
  }

  // LINE、Facebook、Instagram 等內建瀏覽器通常無法下載檔案
  const inApp = /Line\/|FBAN|FBAV|Instagram|Threads|MicroMessenger|; wv\)/i.test(navigator.userAgent);
  let cards = {}, format = 'post';
  async function showCard(a, share, want) {
    const id = renderId;
    format = want;
    $('#slot').classList.toggle('tall', want === 'story');
    $('#card-note').textContent = '';
    if (!cards[want]) {
      $('#card-actions').hidden = true;
      $('#slot').innerHTML = '<p role="status">正在繪製你的探索卡…</p>';
      try {
        const made = await window.BM_CARD.make(a.primary, a.secondary, want);
        if (id !== renderId) return;                     // 已離開結果頁
        cards[want] = made;
      } catch {
        if (id !== renderId || format !== want) return;
        $('#slot').innerHTML = '<p>探索卡沒有成功畫出來。</p><button class="btn quiet" type="button" id="retry">再畫一次</button>';
        $('#retry').onclick = () => showCard(a, share, want);
        return;
      }
    }
    if (format !== want) return;                         // 等待時又切換了尺寸
    card = cards[want];
    $('#slot').innerHTML = `<button type="button" id="zoom" aria-label="放大探索卡"><img src="${card.dataUrl}" alt="${a.P.name}探索卡，次要角色${a.S.name}" width="1080" height="${want === 'story' ? 1920 : 1350}"></button>`;
    $('#card-actions').hidden = false;
    $('#zoom').onclick = openCard;
    $('#download').onclick = download;
    const file = new File([card.blob], card.name, { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      $('#native').hidden = false;
      $('#native').onclick = async () => {
        try { await navigator.share({ files: [file], text: share }); }
        catch (e) { if (e.name !== 'AbortError') $('#card-note').textContent = '這個瀏覽器沒有開放分享，可以先下載探索卡再傳給朋友。'; }
      };
    }
  }
  function openCard() {
    $('#card-full').src = card.dataUrl; $('#card-full').alt = '你的探索卡';
    $('#card-dialog').showModal();
  }
  function download() {
    if (inApp) return openCard();
    const link = document.createElement('a'), url = URL.createObjectURL(card.blob);
    link.href = url; link.download = card.name;
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    $('#card-note').innerHTML = '已送出下載。沒有看到檔案的話，可以<button type="button" class="text-btn" id="open-card">打開大圖</button>長按儲存。';
    $('#open-card').onclick = openCard;
  }
  async function copy(text, note, done) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch {
      const t = document.createElement('textarea');
      t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select();
      try { ok = document.execCommand('copy'); } catch { /* 下方提示手動複製 */ }
      t.remove();
    }
    $(note).textContent = ok ? done : `這個瀏覽器不允許自動複製，請長按選取：${text}`;
  }

  function clear() { answers = Array(12).fill(null); card = null; cards = {}; $('#card-full').removeAttribute('src'); wipe(); }
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => {
    if (e.target === d || e.target.closest('[data-close]')) d.close();
  }));
  $('#restart-yes').onclick = () => { $('#restart-dialog').close(); clear(); step = 'home'; history.replaceState({ step }, ''); render(); };

  restore();
  try { history.replaceState({ step }, ''); } catch { /* 同上 */ }
  render();
})();
