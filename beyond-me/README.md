# Yun端｜另一個我 Beyond Me　V1.0

直接雙擊 `index.html` 就能在電腦上預覽完整流程，包含下載探索卡。

## 上線前只要改 `js/config.js`

| 設定 | 用途 | 留空時 |
|---|---|---|
| `siteUrl` | 正式網址，會印在探索卡底部並附在分享文字後 | 卡片與文字不顯示網址 |
| `fullButton` | 完整版按鈕的文字與連結，完整版上線後把付款頁網址填進 `url` | 按下後顯示「完整版還在製作中」與 LINE 按鈕 |
| `lineUrl` | Yun端官方 LINE 加好友連結 | 不顯示 LINE 按鈕 |
| `newYearUntil` | 「2027，……」新年短句顯示到哪一天，過了自動消失 | 立即不顯示 |

「你的旅伴」、新年短句和「未境的下一站」的文字都在 `js/data.js` 的 `extras`。

## 更新檔案時

修改 CSS 或 JS 後，把 `index.html` 裡所有 `?v=9` 的數字加一，訪客就不會看到舊版本。

## 部署到 GitHub Pages

1. 登入 GitHub，按右上角「+」→ New repository，名稱例如 `beyond-me`，選 Public 後建立。
2. 在新的 repository 頁面按「uploading an existing file」，把**這個資料夾裡面的所有檔案與資料夾**一起拖進去（`index.html` 必須在最外層），按 Commit changes。
3. 到 Settings → Pages，Source 選「Deploy from a branch」，Branch 選 `main`、資料夾選 `/ (root)`，按 Save。
4. 等一兩分鐘，同一頁會出現網址，通常是 `https://你的帳號.github.io/beyond-me/`。
5. 把網址填進 `js/config.js` 的 `siteUrl`。
6. 打開 `index.html`，找到 `og:image` 那段註解，換成你的網址並移除註解符號，LINE／Facebook 分享連結時就會出現預覽圖。

## 檔案說明

```
index.html              首頁與頁面骨架
css/style.css           樣式
js/config.js            網站設定（最常改的檔案）
js/data.js              題庫、章節故事、八種角色、56 種組合文案
js/engine.js            計分、同分規則、分析
js/card.js              探索卡繪製（貼文 1080×1350、限時動態 1080×1920）
js/app.js               畫面流程與按鈕
js/music.js             背景音樂開關
js/local-preview-art.js 只供雙擊預覽時使用，上線後不會載入
assets/                 插畫素材（animations 為循環動畫）
fonts/                  源雲明體（SIL OFL 1.1，可商用，授權全文見 fonts/OFL.txt）
docs/                   素材替換說明、測試結果
```

## 動畫

| 位置 | 效果 |
|---|---|
| 首頁 | 高畫質插畫，圖中的四顆星星輪流閃爍，加上柔光。素材包的 `hero-loop` 只有 352 px，放大會模糊，因此沒有採用 |
| 揭曉頁 | 高畫質卡背不動，中央的書與星光取自 `book-loop`；0.72 秒翻牌 |
| 第一章過場、結果頁結尾、寬螢幕首頁 | `butterfly-loop` 蝴蝶與花瓣 |
| 結果頁 | 角色插畫柔光與小幅浮動 |

使用者的裝置若設定「減少動態效果」，會全部改用靜態圖。動畫不會出現在下載的探索卡裡。
若更換 `card-back.webp` 或 `book-loop`，兩張圖的書本位置需要一致，對位設定在 `css/style.css` 的 `.alive`。

## 背景音樂

`assets/music.mp3`（旅途中，約 79 秒）與 `assets/music-result.mp3`（翻牌後與結果頁，約 70 秒）是為這個工具原創的音樂盒小曲，循環播放，由程式合成，沒有使用第三方錄音或取樣。預設關閉，使用者按右上角按鈕才會下載與播放。想換音樂，用同檔名的 MP3 覆蓋即可，請確認新音樂有商用授權。

## 隱私

答案只存在使用者瀏覽器分頁的 sessionStorage，關閉分頁就消失。程式沒有任何傳送資料的功能，也沒有加入流量統計；字型與圖片都放在同一個網站內。
