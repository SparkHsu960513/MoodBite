# 覓食天氣 MoodBite｜台灣日常飲食顧問（Gemini 版）

已移除 Google Maps / Places API！現在只需要 **Gemini API Key**（搭配免金鑰的 Open-Meteo 即時氣象）即可運作。  
流程：**歡迎畫面（3D 天氣空間）→ 4 題快速問答收集狀態 → 結合即時天氣交給 Gemini → 左右滑動推薦小卡（支援任意卡片數量）**。

---

## ★ API Key 要放哪裡？

打開 [server.py](file:///C:/SharedFiles/Spark/跨領域媒材整合程式設計/Final/server.py#L19-L30)，在最上方的設定區貼上即可（**不會暴露給前端瀏覽器**）：

```python
# 唯一需要填寫的金鑰（留空時自動使用內建台灣在地飲食規則備援）
GEMINI_API_KEY = ""
GEMINI_MODEL = "gemini-2.5-flash"

# 選填：Supabase 雲端資料庫（留空自動使用本地 SQLite）
SUPABASE_URL = ""
SUPABASE_SERVICE_ROLE_KEY = ""
```

> 推薦小卡上的「用 Google 地圖搜附近」按鈕使用**免金鑰的標準搜尋連結**（`https://www.google.com/maps/search/?api=1&query={search_keyword}`），不需要申請 Google Maps API！

---

## ★ Gemini Prompt 與輸出 Schema

你的完整 System Instruction 已內建在 [server.py](file:///C:/SharedFiles/Spark/跨領域媒材整合程式設計/Final/server.py#L41-L78) 的 `GEMINI_SYSTEM_INSTRUCTION` 變數中，隨時可以直接修改（例如未來想讓它回傳 5 道或 6 道菜，前端左右滑動小卡會**自動適應任意卡片數量**，包含箭頭、分頁圓點與序號 `01 / N`）。

```json
{
  "opening_line": "一句簡短回應當下天氣與使用者心情的開場白",
  "recommendations": [
    {
      "dish_name": "具體餐點名稱",
      "category": "首選療癒 | 清爽備案 | 快速省錢",
      "reason": "結合天氣與今日感覺的推薦理由",
      "search_keyword": "適合丟進地圖搜尋的關鍵字",
      "flavor_tags": ["標籤1", "標籤2", "標籤3"]
    }
  ]
}
```

---

## 啟動與測試

- **啟動（Windows）**：雙擊 `start.bat`，或執行 `python server.py` → 開啟 `http://127.0.0.1:8000`
- **測試**：`python -m unittest discover -s tests -v`
- **目錄**：
  - `server.py`：後端代理、Gemini System Instruction、Open-Meteo 即時氣象、SQLite/Supabase
  - `public/index.html`：歡迎畫面 + 問答收集卡片 + 左右滑動推薦小卡 + 側邊抽屜
  - `public/styles.css`：溫暖五彩玻璃擬態與滑動卡片樣式
  - `public/js/weatherScene.js`：Three.js 7 種天氣 3D 空間背景引擎（含離線 2D 視差備援）
  - `public/js/app.js`：問答收集、拖曳/滑動/方向鍵卡片切換、收藏與避雷紀錄
  - `tests/test_server.py`：單元與整合測試
