/* 背景音樂：預設關閉，由使用者按右上角按鈕開啟。
   旅途中播 music.mp3，翻開卡牌後換成 music-result.mp3；用同檔名覆蓋即可換歌。 */
(() => {
  const SRC = { journey: 'assets/music.mp3', result: 'assets/music-result.mp3' }, VOLUME = .55;
  const btn = document.getElementById('music'), label = btn.querySelector('span');
  const tracks = {};
  let on = false, noteTimer = 0, turn = 0;

  // 翻開卡牌的那一刻起，就算進入結果
  const scene = () => document.body.dataset.time === 'result' || document.querySelector('#stage.opened') ? 'result' : 'journey';
  function show(text) {
    btn.setAttribute('aria-pressed', on);
    label.textContent = text || (on ? '關閉音樂' : '開啟音樂');
    btn.classList.toggle('note', !!text);        // 有訊息時，每一頁都顯示文字
  }
  // 需要時才建立並下載
  function track(name) {
    if (!tracks[name]) {
      const audio = new Audio(SRC[name]);
      audio.loop = true; audio.preload = 'auto'; audio.volume = 0;
      tracks[name] = { audio, src: SRC[name], timer: 0 };
    }
    return tracks[name];
  }
  // 固定步數，不依賴讀回的音量（iPhone 不允許網頁調整音量）
  function fade(t, to, sec, done) {
    clearInterval(t.timer);
    const from = t.audio.volume, n = Math.round(sec * 25);
    let i = 0;
    t.timer = setInterval(() => {
      const k = ++i / n;                          // 收尾用平方曲線，漸弱比較自然
      t.audio.volume = to < from ? to + (from - to) * (1 - k) ** 2 : from + (to - from) * k;
      if (i === n) { clearInterval(t.timer); done?.(); }
    }, 40);
  }
  const wait = sec => new Promise(ok => setTimeout(ok, sec * 1000));

  async function start(t) {
    try { await t.audio.play(); }
    catch (e) {
      if (e.name === 'AbortError' || t.audio.src.startsWith('blob:')) throw e;
      // 有些環境不允許直接串流音檔，改成先下載再播放
      const r = await fetch(t.src);
      if (!r.ok) throw e;
      t.audio.src = URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' }));
      await t.audio.play();
    }
  }
  // 換歌：舊曲先收掉，停一拍，新曲再從頭開始，兩首不重疊
  async function play(first) {
    const name = scene(), t = track(name), mine = ++turn;
    const old = Object.values(tracks).filter(x => x !== t && !x.audio.paused);
    const valid = () => on && mine === turn;
    clearTimeout(noteTimer);
    clearInterval(t.timer);
    if (first) show('音樂載入中');
    try {
      const quiet = old.length ? wait(2.1) : null;
      old.forEach(x => fade(x, 0, 1.6, () => x.audio.pause()));
      t.audio.muted = !!quiet;                   // 先在點擊當下靜音啟動，iPhone 才允許稍後出聲
      if (quiet) t.audio.volume = 0;
      await start(t);
      await quiet;
      if (!valid()) { if (scene() !== name || !on) t.audio.pause(); return; }
      if (quiet) { t.audio.currentTime = 0; t.audio.muted = false; }
      show();
      fade(t, VOLUME, .9);
    } catch (e) {
      if (!valid() || e.name === 'AbortError') return;
      on = false;
      show('這裡無法播放音樂');
      noteTimer = setTimeout(() => show(), 4000);
    }
  }
  btn.addEventListener('click', () => {
    on = !on;
    if (on) return play(true);
    turn++;
    show();
    Object.values(tracks).forEach(t => fade(t, 0, .8, () => t.audio.pause()));
  });
  // 換頁與翻牌時由 app.js 通知
  let current = '';
  addEventListener('bm:step', e => {
    const changed = current !== scene();
    current = scene();
    if (!on) return;
    if (e.detail === 'reveal') track('result');       // 揭曉頁先載好下一首
    if (changed) play();
  });
  current = scene();

  // 切到其他分頁或鎖定螢幕時暫停，回來再繼續
  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    if (document.hidden) Object.values(tracks).forEach(t => { clearInterval(t.timer); t.audio.pause(); }); else play();
  });
  show();
  btn.hidden = false;
})();
