# 覓食天氣 MoodBite

MoodBite 是可以直接用 VS Code 預覽的靜態網頁。推薦、收藏與吃過紀錄都在瀏覽器的 `localStorage` 保存，不需要啟動 Python、設定 API key 或自行架設後端。

## 用 VS Code 預覽

1. 在 VS Code 開啟這個專案資料夾。
2. 用 Online Streamer 開啟 `public/index.html`。
3. 按照擴充套件提供的預覽方式查看網頁。

若預覽未正常載入，請在擴充套件中用本機預覽方式開啟 `public/index.html`，並確認它支援 JavaScript module。

## 網頁功能

- 依心情、食量、預算與避吃項目產生在地餐點建議。
- 透過 Open-Meteo 取得目前天氣；無法連線時使用內建天氣備援。
- 使用瀏覽器定位時，瀏覽器可能要求位置權限；拒絕後會採用台北預設位置。
- 收藏、避雷與吃過紀錄存在目前瀏覽器的本機儲存空間。
- 推薦卡可用 Google 地圖搜尋連結查找附近餐點。

## Gemini API 模式

在 `public/js/app.js` 修改 `GEMINI_KEY_SOURCE`：

- `'browser'`：使用 `GEMINI_BROWSER_API_KEY`，或在首頁按「設定 Gemini API Key」存到目前瀏覽器。
- `'vercel'`：由 `/api/recommend` 呼叫 Gemini，API key 從 Vercel 專案的 `GEMINI_KEY` 環境變數讀取。這個模式只在 Vercel 部署可用。

瀏覽器模式會讓 API key 出現在前端請求中；公開部署建議選 Vercel 模式，並將 key 設為 Vercel 環境變數。

## 檔案

- `public/index.html`：網頁入口
- `public/styles.css`：介面樣式
- `public/js/app.js`：互動、問答與本機資料
- `public/js/staticFallback.js`：免後端天氣與推薦功能
- `public/js/weatherScene.js`：天氣背景動畫
- `api/recommend.py`：Vercel Gemini 代理 Function

推薦、收藏與吃過紀錄仍在瀏覽器本機保存；不需要本機 Python 伺服器或資料庫。選用 Gemini 的 Vercel 模式時，網站會呼叫 `api/recommend.py`。
