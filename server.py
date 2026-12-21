#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
覓食天氣 MoodBite — 情境與體感飲食顧問（Gemini 版，免 Google Maps API）
後端代理伺服器 + 本地 SQLite / 選用 Supabase 雲端資料庫

執行方式：
    python server.py
預設網址：
    http://127.0.0.1:8000
"""

# ==============================================================================
# ★ API KEY 與服務設定區（請直接將你的金鑰貼在下方雙引號內）
# ★ 安全保證：此檔案只在後端執行，金鑰絕對不會暴露給前端瀏覽器！
# ★ 已移除 Google Maps / Places API；現在只需要設定 GEMINI_KEY 即可！
# ★ 若暫時留空，系統會自動啟用內建「台灣在地飲食規則備援」供完整體驗。
# ==============================================================================

# 1. Google Gemini API 金鑰（用於依天氣與心情推薦具體台灣料理）
#    申請位置：Google AI Studio (https://aistudio.google.com/apikey)
#    Vercel 請設定 Environment Variable：GEMINI_KEY
GEMINI_KEY = ""
# 舊名稱保留給本機舊設定使用；程式會優先讀取 GEMINI_KEY。
GEMINI_API_KEY = ""

# 2. Gemini 模型名稱（可依你帳號權限更改，如 gemini-2.5-flash 或 gemini-2.0-flash）
GEMINI_MODEL = "gemini-2.5-flash"

# 3. （選填）Supabase 雲端資料庫設定（留空時自動使用本地 data/dining.db SQLite）
#    若要接雲端 DB，請先在 Supabase SQL Editor 執行專案根目錄的 supabase_schema.sql
SUPABASE_URL = ""                # 例如：https://abcdefghijk.supabase.co
SUPABASE_SERVICE_ROLE_KEY = ""   # 請放 Service Role Key（僅限後端使用）

# 4. 伺服器與快取設定
SERVER_HOST = "127.0.0.1"
SERVER_PORT = 8000
WEATHER_CACHE_TTL_SEC = 600      # 氣象快取 10 分鐘
EXTERNAL_TIMEOUT_SEC = 15        # 外部 API 逾時（秒）

# ==============================================================================
# ★ Gemini AI System Instruction（可依需求微調）
# ==============================================================================
GEMINI_SYSTEM_INSTRUCTION = """你是一位懂吃、懂生活、語氣自然且有溫度的台灣日常飲食顧問。
你的任務是根據「當下即時天氣」與「使用者今天的身心狀態、胃口、預算及補充條件」，推薦 3 道最適合現在吃的具體餐點。

### 判斷與推薦原則
1. **天候與體感連結**：必須明確呼應當下的氣溫、體感溫度與降雨狀況（例如濕冷、風大適合熱湯或辛香料暖胃；悶熱適合清爽、微酸或好入口的餐點）。
2. **情緒與胃口對齊**：
   - 若使用者「快沒電/累了」，優先推薦不需要費力處理（如不用啃骨頭、不用剝殼）、有療癒感或暖胃的餐點。
   - 若「壓力大/想發洩」，可推薦重口味、微辣、酥脆或咀嚼感強的料理。
   - 若「超餓/想吃飽」，確保主食份量充足。
3. **台灣在地可及性**：只推薦在台灣一般街邊小吃、便當店、麵店、夜市、超商或常見外送平台容易買到的料理。避免冷門、需要自己大費周章料理、或超出使用者預算範圍的品項。
4. **嚴格遵守負面條件**：若使用者的「補充說明」中有提到不想吃的東西（例如：昨天吃過炸物、不吃辣、不吃牛、不想咬太硬），3 道推薦必須全部嚴格避開。
5. **差異化配置**：3 道推薦必須分別屬於三個不同定位：
   - 第 1 道：`首選療癒`（最貼合當下情緒與天氣）
   - 第 2 道：`清爽備案`（相對無負擔、好消化）
   - 第 3 道：`快速省錢`（方便買、出餐快、高 CP 值）

### 語氣與格式要求
- 語氣像身邊很懂吃的朋友，簡潔、口語、真誠，**不要**過度誇張、不要用說教或罐頭雞湯語氣（避免「親愛的」、「記得要好好愛自己喔」這類詞彙）。
- `search_keyword` 必須是簡短精準的料理名稱（例如「剝皮辣椒雞湯麵」、「越式豬肉河粉」），方便前端直接串接 Google Maps 搜尋附近店家。
- **必須嚴格輸出合法的 JSON 格式**，不要附加任何 Markdown 標記（如 ```json）或額外的開場白/結尾文字。

### 輸出 JSON Schema
{
  "opening_line": "一句簡短回應當下天氣與使用者心情的開場白（約 15–30 字）",
  "recommendations": [
    {
      "dish_name": "具體餐點名稱",
      "category": "首選療癒 | 清爽備案 | 快速省錢",
      "reason": "結合天氣與今日感覺的推薦理由（1–2 句，約 25–45 字）",
      "search_keyword": "適合丟進地圖搜尋的關鍵字",
      "flavor_tags": ["標籤1", "標籤2", "標籤3"]
    }
  ]
}"""

# ==============================================================================
# 以上為設定區；下方為伺服器主程式（一般情況無需修改）
# ==============================================================================

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, quote, urlparse
from urllib.request import Request, urlopen
import datetime as dt
import json
import mimetypes
import os
import random
import re
import sqlite3
import threading
import time
import traceback
import uuid


def _cfg(name: str, default: str) -> str:
    env_val = os.environ.get(name, "").strip()
    return env_val if env_val else (default or "").strip()


def gemini_api_key() -> str:
    """讀取 Gemini 金鑰；Vercel 使用 GEMINI_KEY，舊設定仍相容。"""
    return _cfg("GEMINI_KEY", GEMINI_KEY) or _cfg("GEMINI_API_KEY", GEMINI_API_KEY)


BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "dining.db"
DEFAULT_COORDS = {"lat": 25.033964, "lng": 121.564468, "label": "台北信義"}


# ==============================================================================
# 簡易 TTL 網格快取（氣象查詢快取）
# ==============================================================================
class TTLCache:
    def __init__(self) -> None:
        self._store: dict[str, tuple[float, Any]] = {}
        self._lock = threading.Lock()

    def get(self, key: str) -> Any:
        with self._lock:
            entry = self._store.get(key)
            if not entry:
                return None
            expires_at, value = entry
            if time.time() > expires_at:
                self._store.pop(key, None)
                return None
            return value

    def set(self, key: str, value: Any, ttl_sec: int) -> None:
        with self._lock:
            self._store[key] = (time.time() + ttl_sec, value)


WEATHER_CACHE = TTLCache()


def grid_key(lat: float, lng: float, step: float = 0.01) -> str:
    return f"{round(lat / step) * step:.2f}:{round(lng / step) * step:.2f}"


def now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).isoformat()


def http_json(
    url: str,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    payload: Any = None,
    timeout: int = EXTERNAL_TIMEOUT_SEC,
) -> Any:
    req_headers = {"User-Agent": "MoodBite-DiningRecommender/2.0"}
    if headers:
        req_headers.update(headers)
    data = None
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        req_headers.setdefault("Content-Type", "application/json; charset=utf-8")
    req = Request(url, data=data, headers=req_headers, method=method)
    with urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else {}


# ==============================================================================
# 資料庫層：預設 SQLite，設定 Supabase 後自動切換雲端 DB
# ==============================================================================
class LocalStore:
    def __init__(self, db_path: Path = DB_PATH) -> None:
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self._conn = sqlite3.connect(str(self.db_path), check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._init_schema()

    def _init_schema(self) -> None:
        with self._lock:
            cur = self._conn.cursor()
            cur.executescript(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    nickname TEXT NOT NULL,
                    default_radius_m INTEGER NOT NULL DEFAULT 800,
                    default_price_level INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS dining_logs (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    place_id TEXT NOT NULL,
                    place_name TEXT NOT NULL,
                    eaten_at TEXT NOT NULL,
                    rating INTEGER,
                    tag TEXT,
                    FOREIGN KEY(user_id) REFERENCES users(id)
                );
                CREATE INDEX IF NOT EXISTS idx_dining_logs_user ON dining_logs(user_id, eaten_at DESC);
                CREATE TABLE IF NOT EXISTS place_preferences (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL,
                    place_id TEXT NOT NULL,
                    place_name TEXT NOT NULL,
                    status TEXT NOT NULL CHECK(status IN ('whitelist', 'blacklist')),
                    note TEXT DEFAULT '',
                    updated_at TEXT NOT NULL,
                    UNIQUE(user_id, place_id),
                    FOREIGN KEY(user_id) REFERENCES users(id)
                );
                """
            )
            self._conn.commit()

    def close(self) -> None:
        with self._lock:
            self._conn.close()

    def get_or_create_user(self, user_id: str | None = None, nickname: str | None = None) -> dict[str, Any]:
        clean_name = (nickname or "").strip()[:32] or "美食探險家"
        with self._lock:
            if user_id:
                row = self._conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
                if row:
                    if nickname and nickname.strip() and row["nickname"] != clean_name:
                        self._conn.execute("UPDATE users SET nickname = ? WHERE id = ?", (clean_name, user_id))
                        self._conn.commit()
                        row = self._conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
                    return dict(row)
            if nickname and nickname.strip():
                row = self._conn.execute(
                    "SELECT * FROM users WHERE nickname = ? ORDER BY created_at ASC LIMIT 1", (clean_name,)
                ).fetchone()
                if row:
                    return dict(row)
            new_id = user_id or f"u_{uuid.uuid4().hex[:12]}"
            created = now_iso()
            self._conn.execute(
                "INSERT INTO users (id, nickname, default_radius_m, default_price_level, created_at) VALUES (?, ?, ?, ?, ?)",
                (new_id, clean_name, 800, 0, created),
            )
            self._conn.commit()
            return {
                "id": new_id,
                "nickname": clean_name,
                "default_radius_m": 800,
                "default_price_level": 0,
                "created_at": created,
            }

    def get_user(self, user_id: str) -> dict[str, Any] | None:
        with self._lock:
            row = self._conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
            return dict(row) if row else None

    def list_preferences(self, user_id: str) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM place_preferences WHERE user_id = ? ORDER BY updated_at DESC",
                (user_id,),
            ).fetchall()
            return [dict(r) for r in rows]

    def upsert_preference(
        self, user_id: str, place_id: str, place_name: str, status: str, note: str = ""
    ) -> dict[str, Any]:
        if status not in ("whitelist", "blacklist"):
            raise ValueError("status 必須為 whitelist 或 blacklist")
        self.get_or_create_user(user_id=user_id)
        updated = now_iso()
        with self._lock:
            existing = self._conn.execute(
                "SELECT id FROM place_preferences WHERE user_id = ? AND place_id = ?",
                (user_id, place_id),
            ).fetchone()
            if existing:
                pref_id = existing["id"]
                self._conn.execute(
                    "UPDATE place_preferences SET place_name = ?, status = ?, note = ?, updated_at = ? WHERE id = ?",
                    (place_name[:80], status, note[:200], updated, pref_id),
                )
            else:
                pref_id = f"p_{uuid.uuid4().hex[:12]}"
                self._conn.execute(
                    "INSERT INTO place_preferences (id, user_id, place_id, place_name, status, note, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (pref_id, user_id, place_id, place_name[:80], status, note[:200], updated),
                )
            self._conn.commit()
        return {
            "id": pref_id,
            "user_id": user_id,
            "place_id": place_id,
            "place_name": place_name[:80],
            "status": status,
            "note": note[:200],
            "updated_at": updated,
        }

    def delete_preference(self, user_id: str, place_id: str) -> bool:
        with self._lock:
            cur = self._conn.execute(
                "DELETE FROM place_preferences WHERE user_id = ? AND place_id = ?",
                (user_id, place_id),
            )
            self._conn.commit()
            return cur.rowcount > 0

    def list_dining_logs(self, user_id: str, limit: int = 50) -> list[dict[str, Any]]:
        with self._lock:
            rows = self._conn.execute(
                "SELECT * FROM dining_logs WHERE user_id = ? ORDER BY eaten_at DESC LIMIT ?",
                (user_id, max(1, min(200, limit))),
            ).fetchall()
            return [dict(r) for r in rows]

    def add_dining_log(
        self, user_id: str, place_id: str, place_name: str, rating: int | None = None, tag: str = ""
    ) -> dict[str, Any]:
        self.get_or_create_user(user_id=user_id)
        log_id = f"l_{uuid.uuid4().hex[:12]}"
        eaten_at = now_iso()
        clean_rating = max(1, min(5, int(rating))) if rating is not None else None
        with self._lock:
            self._conn.execute(
                "INSERT INTO dining_logs (id, user_id, place_id, place_name, eaten_at, rating, tag) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (log_id, user_id, place_id, place_name[:80], eaten_at, clean_rating, tag[:40]),
            )
            self._conn.commit()
        return {
            "id": log_id,
            "user_id": user_id,
            "place_id": place_id,
            "place_name": place_name[:80],
            "eaten_at": eaten_at,
            "rating": clean_rating,
            "tag": tag[:40],
        }

    def delete_dining_log(self, log_id: str) -> bool:
        with self._lock:
            cur = self._conn.execute("DELETE FROM dining_logs WHERE id = ?", (log_id,))
            self._conn.commit()
            return cur.rowcount > 0


class SupabaseStore:
    def __init__(self, url: str, service_key: str) -> None:
        self.base_url = url.rstrip("/") + "/rest/v1"
        self.headers = {
            "apikey": service_key,
            "Authorization": f"Bearer {service_key}",
            "Prefer": "return=representation",
        }

    def _req(self, path: str, method: str = "GET", payload: Any = None, extra_headers: dict[str, str] | None = None) -> Any:
        headers = dict(self.headers)
        if extra_headers:
            headers.update(extra_headers)
        return http_json(f"{self.base_url}/{path}", method=method, headers=headers, payload=payload)

    def get_or_create_user(self, user_id: str | None = None, nickname: str | None = None) -> dict[str, Any]:
        clean_name = (nickname or "").strip()[:32] or "美食探險家"
        if user_id:
            rows = self._req(f"users?id=eq.{quote(user_id)}&select=*")
            if rows:
                return rows[0]
        if nickname and nickname.strip():
            rows = self._req(f"users?nickname=eq.{quote(clean_name)}&select=*&limit=1")
            if rows:
                return rows[0]
        new_user = {
            "id": user_id or f"u_{uuid.uuid4().hex[:12]}",
            "nickname": clean_name,
            "default_radius_m": 800,
            "default_price_level": 0,
            "created_at": now_iso(),
        }
        rows = self._req("users", method="POST", payload=new_user)
        return rows[0] if rows else new_user

    def get_user(self, user_id: str) -> dict[str, Any] | None:
        rows = self._req(f"users?id=eq.{quote(user_id)}&select=*")
        return rows[0] if rows else None

    def list_preferences(self, user_id: str) -> list[dict[str, Any]]:
        return self._req(f"place_preferences?user_id=eq.{quote(user_id)}&order=updated_at.desc") or []

    def upsert_preference(
        self, user_id: str, place_id: str, place_name: str, status: str, note: str = ""
    ) -> dict[str, Any]:
        if status not in ("whitelist", "blacklist"):
            raise ValueError("status 必須為 whitelist 或 blacklist")
        self.get_or_create_user(user_id=user_id)
        payload = {
            "id": f"p_{uuid.uuid4().hex[:12]}",
            "user_id": user_id,
            "place_id": place_id,
            "place_name": place_name[:80],
            "status": status,
            "note": note[:200],
            "updated_at": now_iso(),
        }
        rows = self._req(
            "place_preferences?on_conflict=user_id,place_id",
            method="POST",
            payload=payload,
            extra_headers={"Prefer": "resolution=merge-duplicates,return=representation"},
        )
        return rows[0] if rows else payload

    def delete_preference(self, user_id: str, place_id: str) -> bool:
        self._req(f"place_preferences?user_id=eq.{quote(user_id)}&place_id=eq.{quote(place_id)}", method="DELETE")
        return True

    def list_dining_logs(self, user_id: str, limit: int = 50) -> list[dict[str, Any]]:
        return self._req(f"dining_logs?user_id=eq.{quote(user_id)}&order=eaten_at.desc&limit={max(1, min(200, limit))}") or []

    def add_dining_log(
        self, user_id: str, place_id: str, place_name: str, rating: int | None = None, tag: str = ""
    ) -> dict[str, Any]:
        self.get_or_create_user(user_id=user_id)
        payload = {
            "id": f"l_{uuid.uuid4().hex[:12]}",
            "user_id": user_id,
            "place_id": place_id,
            "place_name": place_name[:80],
            "eaten_at": now_iso(),
            "rating": max(1, min(5, int(rating))) if rating is not None else None,
            "tag": tag[:40],
        }
        rows = self._req("dining_logs", method="POST", payload=payload)
        return rows[0] if rows else payload

    def delete_dining_log(self, log_id: str) -> bool:
        self._req(f"dining_logs?id=eq.{quote(log_id)}", method="DELETE")
        return True


LOCAL_STORE = LocalStore()


def get_store() -> tuple[Any, str]:
    sb_url = _cfg("SUPABASE_URL", SUPABASE_URL)
    sb_key = _cfg("SUPABASE_SERVICE_ROLE_KEY", SUPABASE_SERVICE_ROLE_KEY)
    if sb_url and sb_key:
        return SupabaseStore(sb_url, sb_key), "supabase"
    return LOCAL_STORE, "sqlite"


# ==============================================================================
# 氣象服務：Open-Meteo 即時天氣（免 API Key）
# ==============================================================================
def classify_weather_mood(weather_code: int, apparent_temp: float, precipitation: float, is_day: int) -> dict[str, str]:
    if weather_code in (95, 96, 99):
        return {"mood": "storm", "label": "雷陣雨"}
    if precipitation >= 0.3 or weather_code in (51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82):
        return {"mood": "rainy", "label": "下雨天"}
    if is_day == 0 and apparent_temp >= 14:
        return {"mood": "night", "label": "暖夜微風"}
    if apparent_temp >= 30:
        return {"mood": "hot", "label": "炎熱悶熱"}
    if apparent_temp <= 15:
        return {"mood": "cold", "label": "微涼偏冷"}
    if weather_code in (3, 45, 48):
        return {"mood": "cloudy", "label": "多雲微陰"}
    if weather_code in (1, 2):
        return {"mood": "cloudy", "label": "晴時多雲"}
    if weather_code in (71, 73, 75, 77, 85, 86):
        return {"mood": "cold", "label": "冷冽寒風"}
    return {"mood": "sunny", "label": "晴朗暖陽"}


def fetch_weather(lat: float, lng: float) -> dict[str, Any]:
    cache_key = f"w:{grid_key(lat, lng)}"
    cached = WEATHER_CACHE.get(cache_key)
    if cached:
        return {**cached, "cached": True}

    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat:.5f}&longitude={lng:.5f}"
        "&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day"
        "&timezone=auto"
    )
    try:
        data = http_json(url, timeout=8)
        cur = data.get("current", {})
        temp = float(cur.get("temperature_2m", 23.0))
        apparent = float(cur.get("apparent_temperature", temp))
        precip = float(cur.get("precipitation", 0.0))
        code = int(cur.get("weather_code", 0))
        wind = float(cur.get("wind_speed_10m", 5.0))
        is_day = int(cur.get("is_day", 1))
        cls = classify_weather_mood(code, apparent, precip, is_day)
        result = {
            "temperature_c": round(temp, 1),
            "apparent_temp_c": round(apparent, 1),
            "precipitation_mm": round(precip, 2),
            "weather_code": code,
            "wind_speed_kmh": round(wind, 1),
            "is_day": is_day,
            "mood": cls["mood"],
            "condition_label": cls["label"],
            "source": "open-meteo",
            "cached": False,
        }
        WEATHER_CACHE.set(cache_key, result, WEATHER_CACHE_TTL_SEC)
        return result
    except Exception:
        hour = dt.datetime.now().hour
        is_day = 1 if 6 <= hour < 18 else 0
        fallback_temp = 24.0 if is_day else 19.5
        cls = classify_weather_mood(0 if is_day else 1, fallback_temp, 0.0, is_day)
        return {
            "temperature_c": fallback_temp,
            "apparent_temp_c": fallback_temp,
            "precipitation_mm": 0.0,
            "weather_code": 0,
            "wind_speed_kmh": 6.5,
            "is_day": is_day,
            "mood": cls["mood"],
            "condition_label": f"{cls['label']}（備援）",
            "source": "fallback",
            "cached": False,
        }


# ==============================================================================
# Gemini 飲食顧問：嚴格遵循使用者指定的 System Instruction 與 JSON Schema
# ==============================================================================
def _strip_json_fences(raw: str) -> str:
    text = raw.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()


def _normalize_ai_response(parsed: dict[str, Any]) -> dict[str, Any]:
    opening = str(parsed.get("opening_line", "")).strip()[:80]
    if not opening:
        opening = "依今天的天氣與你的狀態，挑了這幾道最適合現在吃的。"

    raw_recs = parsed.get("recommendations", [])
    if not isinstance(raw_recs, list) or not raw_recs:
        raise ValueError("recommendations 為空或格式錯誤")

    cleaned: list[dict[str, Any]] = []
    for idx, item in enumerate(raw_recs):
        if not isinstance(item, dict):
            continue
        dish_name = str(item.get("dish_name", "")).strip()[:40]
        if not dish_name:
            continue
        category = str(item.get("category", "")).strip()
        if not category:
            category = ["首選療癒", "清爽備案", "快速省錢"][idx % 3]
        reason = str(item.get("reason", "")).strip()[:120] or "跟今天的天氣和你的胃口很搭。"
        search_keyword = str(item.get("search_keyword", dish_name)).strip()[:30] or dish_name
        tags_raw = item.get("flavor_tags", [])
        if isinstance(tags_raw, list):
            tags = [str(t).strip()[:12] for t in tags_raw if str(t).strip()][:5]
        else:
            tags = []
        cleaned.append(
            {
                "dish_name": dish_name,
                "category": category,
                "reason": reason,
                "search_keyword": search_keyword,
                "flavor_tags": tags,
                "maps_search_url": f"https://www.google.com/maps/search/?api=1&query={quote(search_keyword)}",
            }
        )

    if not cleaned:
        raise ValueError("沒有任何合法的推薦餐點")

    return {"opening_line": opening, "recommendations": cleaned}


def ask_gemini_for_dishes(
    weather: dict[str, Any],
    survey: dict[str, Any],
    recent_dishes: list[str],
    blacklist_dishes: list[str],
    api_key: str,
    model: str,
    shuffle_seed: int = 0,
) -> dict[str, Any]:
    negative_notes: list[str] = []
    if survey.get("avoid_tags"):
        negative_notes.extend([str(t) for t in survey["avoid_tags"] if str(t).strip()])
    if survey.get("extra_note"):
        negative_notes.append(str(survey["extra_note"]).strip())
    if blacklist_dishes:
        negative_notes.append("先前標記不想吃的餐點：" + "、".join(blacklist_dishes[:10]))

    user_prompt_parts = [
        "### 當下即時天氣",
        f"- 地區：{survey.get('location_label', '台灣')}",
        f"- 天氣狀態：{weather.get('condition_label', '多雲')}",
        f"- 氣溫：{weather.get('temperature_c', 23)}°C",
        f"- 體感溫度：{weather.get('apparent_temp_c', 23)}°C",
        f"- 降雨量：{weather.get('precipitation_mm', 0)} mm",
        f"- 風速：{weather.get('wind_speed_kmh', 6)} km/h",
        "",
        "### 使用者今天填寫的問卷狀態",
        f"- 身心狀態／情緒：{survey.get('mood_label', '還算平靜')}",
        f"- 現在胃口：{survey.get('appetite_label', '剛剛好')}",
        f"- 預算範圍：{survey.get('budget_label', '100–200 元')}",
        f"- 補充說明與不想吃的條件：{'；'.join(negative_notes) if negative_notes else '無特別限制'}",
    ]
    if recent_dishes:
        user_prompt_parts.append(f"- 近期已經吃過（請盡量避開重複）：{'、'.join(recent_dishes[:8])}")
    if shuffle_seed > 0:
        user_prompt_parts.append(f"- 重抽換菜編號：第 {shuffle_seed} 次重抽（請務必換成和前一次明顯不同的 3 道台灣料理，不要重複！）")

    user_prompt_parts.append("\n請直接輸出合法 JSON。")

    schema = {
        "type": "OBJECT",
        "properties": {
            "opening_line": {"type": "STRING"},
            "recommendations": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "dish_name": {"type": "STRING"},
                        "category": {"type": "STRING"},
                        "reason": {"type": "STRING"},
                        "search_keyword": {"type": "STRING"},
                        "flavor_tags": {"type": "ARRAY", "items": {"type": "STRING"}},
                    },
                    "required": ["dish_name", "category", "reason", "search_keyword", "flavor_tags"],
                },
            },
        },
        "required": ["opening_line", "recommendations"],
    }

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{quote(model)}:generateContent?key={quote(api_key)}"
    payload = {
        "systemInstruction": {"parts": [{"text": GEMINI_SYSTEM_INSTRUCTION}]},
        "contents": [{"role": "user", "parts": [{"text": "\n".join(user_prompt_parts)}]}],
        "generationConfig": {
            "temperature": 0.85 if shuffle_seed == 0 else 1.05,
            "responseMimeType": "application/json",
            "responseSchema": schema,
        },
    }

    res = http_json(url, method="POST", payload=payload, timeout=EXTERNAL_TIMEOUT_SEC + 5)
    raw_text = (
        res.get("candidates", [{}])[0]
        .get("content", {})
        .get("parts", [{}])[0]
        .get("text", "")
    )
    if not raw_text:
        raise ValueError("Gemini 回傳空內容")

    parsed = json.loads(_strip_json_fences(raw_text))
    return _normalize_ai_response(parsed)


# ==============================================================================
# 無 Gemini API Key / 逾時時的台灣在地規則備援（完全相容相同 JSON Schema）
# ==============================================================================
DISH_POOL: list[dict[str, Any]] = [
    # 首選療癒
    {"dish_name": "剝皮辣椒雞湯麵", "category": "首選療癒", "search_keyword": "剝皮辣椒雞湯麵", "flavor_tags": ["暖胃熱湯", "微甘微辣", "好入口"], "flags": ["hot", "soup", "spicy", "soft", "comfort"], "budget_max": 220},
    {"dish_name": "濃郁豚骨拉麵", "category": "首選療癒", "search_keyword": "豚骨拉麵", "flavor_tags": ["濃郁高湯", "暖身飽足", "免啃骨"], "flags": ["hot", "soup", "soft", "comfort", "pork"], "budget_max": 320},
    {"dish_name": "日式滑蛋豬排丼", "category": "首選療癒", "search_keyword": "豬排丼", "flavor_tags": ["鹹甜滑蛋", "紮實飽足", "酥脆滿足"], "flags": ["hot", "fried", "heavy", "comfort", "pork"], "budget_max": 260},
    {"dish_name": "紅燒半筋半肉牛肉麵", "category": "首選療癒", "search_keyword": "紅燒牛肉麵", "flavor_tags": ["濃郁牛骨", "暖胃過癮", "大份量"], "flags": ["hot", "soup", "beef", "heavy", "comfort"], "budget_max": 280},
    {"dish_name": "韓式泡菜豆腐鍋", "category": "首選療癒", "search_keyword": "泡菜豆腐鍋", "flavor_tags": ["酸辣夠味", "熱湯舒壓", "免啃骨"], "flags": ["hot", "soup", "spicy", "soft", "comfort"], "budget_max": 250},
    {"dish_name": "絲瓜蛤蜊湯麵線", "category": "首選療癒", "search_keyword": "絲瓜蛤蜊麵線", "flavor_tags": ["清甜鮮湯", "溫柔暖胃", "滑順好咬"], "flags": ["hot", "soup", "seafood", "soft", "light"], "budget_max": 200},
    {"dish_name": "菇菇麻油雞麵線（素）", "category": "首選療癒", "search_keyword": "素食麻油麵線", "flavor_tags": ["麻油暖香", "全素友善", "滑順暖身"], "flags": ["hot", "soup", "vegetarian", "soft", "comfort"], "budget_max": 180},
    {"dish_name": "麻辣鴨血臭豆腐寬粉", "category": "首選療癒", "search_keyword": "麻辣鴨血臭豆腐", "flavor_tags": ["香麻舒壓", "重口過癮", "夜市經典"], "flags": ["hot", "soup", "spicy", "soft", "comfort"], "budget_max": 160},
    {"dish_name": "香菇肉燥芋頭鹹粥", "category": "首選療癒", "search_keyword": "芋頭鹹粥", "flavor_tags": ["綿密暖胃", "不用費力咬", "古早味"], "flags": ["hot", "soup", "soft", "pork", "light"], "budget_max": 130},

    # 清爽備案
    {"dish_name": "越式豬肉河粉", "category": "清爽備案", "search_keyword": "越式豬肉河粉", "flavor_tags": ["清香檸檬", "湯頭爽口", "好消化"], "flags": ["hot", "soup", "light", "soft", "pork"], "budget_max": 190},
    {"dish_name": "和風胡麻雞肉冷麵", "category": "清爽備案", "search_keyword": "胡麻雞肉冷麵", "flavor_tags": ["沁涼開胃", "低負擔", "香濃胡麻"], "flags": ["cold", "light", "soft"], "budget_max": 160},
    {"dish_name": "鮮蔬嫩雞溫沙拉便當", "category": "清爽備案", "search_keyword": "健康餐盒 嫩雞", "flavor_tags": ["原型食物", "清爽飽足", "色彩豐富"], "flags": ["cold", "light", "healthy"], "budget_max": 190},
    {"dish_name": "夏威夷鮭魚波奇碗", "category": "清爽備案", "search_keyword": "波奇碗 鮭魚", "flavor_tags": ["冰涼爽口", "蛋白質足", "顏值高"], "flags": ["cold", "seafood", "light"], "budget_max": 260},
    {"dish_name": "柚香冷蕎麥麵", "category": "清爽備案", "search_keyword": "冷蕎麥麵", "flavor_tags": ["清爽不膩", "微涼好入口", "輕盈"], "flags": ["cold", "vegetarian", "light", "soft"], "budget_max": 180},
    {"dish_name": "蕃茄蛋花湯配清炒時蔬", "category": "清爽備案", "search_keyword": "蕃茄蛋花湯", "flavor_tags": ["酸甜開胃", "暖胃無負擔", "家常感"], "flags": ["hot", "soup", "vegetarian", "soft", "light"], "budget_max": 130},
    {"dish_name": "檸檬雞絲涼拌米線", "category": "清爽備案", "search_keyword": "涼拌雞絲米線", "flavor_tags": ["微酸開胃", "爽脆輕盈", "悶熱救星"], "flags": ["cold", "light"], "budget_max": 150},

    # 快速省錢
    {"dish_name": "古早味雞肉飯便當", "category": "快速省錢", "search_keyword": "雞肉飯便當", "flavor_tags": ["出餐超快", "香而不膩", "高CP值"], "flags": ["hot", "fast", "soft", "cheap"], "budget_max": 120},
    {"dish_name": "招牌滷肉飯加貢丸湯", "category": "快速省錢", "search_keyword": "滷肉飯 貢丸湯", "flavor_tags": ["百元有找", "隨買隨吃", "台式經典"], "flags": ["hot", "fast", "pork", "cheap", "soft"], "budget_max": 100},
    {"dish_name": "鮮肉餛飩湯麵", "category": "快速省錢", "search_keyword": "鮮肉餛飩麵", "flavor_tags": ["清甜暖胃", "平價飽足", "好吞嚥"], "flags": ["hot", "soup", "pork", "fast", "cheap", "soft"], "budget_max": 110},
    {"dish_name": "超商地瓜＋溏心蛋＋豆漿", "category": "快速省錢", "search_keyword": "便利商店", "flavor_tags": ["免排隊", "控預算", "好消化"], "flags": ["fast", "vegetarian", "healthy", "cheap", "soft"], "budget_max": 100},
    {"dish_name": "蔬菜蛋餅加溫豆漿", "category": "快速省錢", "search_keyword": "蔬菜蛋餅", "flavor_tags": ["銅板輕食", "現做快速", "爽口不膩"], "flags": ["hot", "fast", "vegetarian", "cheap"], "budget_max": 90},
    {"dish_name": "高麗菜水餃配酸辣湯", "category": "快速省錢", "search_keyword": "水餃 酸辣湯", "flavor_tags": ["飽足感強", "隨處可買", "微酸開胃"], "flags": ["hot", "soup", "fast", "cheap", "pork"], "budget_max": 120},
    {"dish_name": "麻醬乾麵配燙青菜", "category": "快速省錢", "search_keyword": "麻醬麵", "flavor_tags": ["濃香順口", "百元搞定", "巷口美味"], "flags": ["hot", "vegetarian", "fast", "cheap", "soft"], "budget_max": 105},
]


def _dish_violates_constraints(dish: dict[str, Any], avoid_text: str) -> bool:
    flags = set(dish.get("flags", []))
    name = dish["dish_name"]
    if any(k in avoid_text for k in ("不吃辣", "不要辣", "怕辣", "戒辣")):
        if "spicy" in flags or "辣" in name or "泡菜" in name:
            return True
    if any(k in avoid_text for k in ("不吃牛", "不要牛", "無牛")):
        if "beef" in flags or "牛" in name:
            return True
    if any(k in avoid_text for k in ("不吃豬", "不要豬", "無豬")):
        if "pork" in flags or "豬" in name or "滷肉" in name or "貢丸" in name or "餛飩" in name or "水餃" in name:
            return True
    if any(k in avoid_text for k in ("海鮮", "魚", "蝦", "蛤", "蚵", "蟹")):
        if "seafood" in flags or any(x in name for x in ("蛤", "魚", "蝦", "鮭")):
            return True
    if any(k in avoid_text for k in ("炸物", "炸", "油炸", "太油")):
        if "fried" in flags or "排" in name and "豬排" in name:
            return True
    if any(k in avoid_text for k in ("素食", "純素", "蔬食", "不吃肉")):
        if "vegetarian" not in flags:
            return True
    if any(k in avoid_text for k in ("不想咬", "太硬", "牙", "懶得咬", "剝殼", "啃骨")):
        if "soft" not in flags and "light" not in flags:
            return True
    return False


def fallback_dishes_by_rules(
    weather: dict[str, Any],
    survey: dict[str, Any],
    recent_dishes: list[str],
    blacklist_dishes: list[str],
    shuffle_seed: int = 0,
) -> dict[str, Any]:
    apparent = float(weather.get("apparent_temp_c", 23.0))
    mood_w = weather.get("mood", "sunny")
    user_mood = survey.get("mood_id", "calm")
    appetite = survey.get("appetite_id", "normal")
    budget_id = survey.get("budget_id", "daily")
    budget_cap = {"budget": 110, "daily": 200, "treat": 400, "any": 999}.get(budget_id, 200)

    avoid_text = " ".join(
        [str(x) for x in survey.get("avoid_tags", [])] + [str(survey.get("extra_note", ""))]
    )
    banned_names = set(recent_dishes + blacklist_dishes)

    rng = random.Random(shuffle_seed * 997 + int(time.time() // 3600))
    categories = ["首選療癒", "清爽備案", "快速省錢"]
    picked: list[dict[str, Any]] = []

    for cat in categories:
        pool = [d for d in DISH_POOL if d["category"] == cat and not _dish_violates_constraints(d, avoid_text)]
        if not pool:
            pool = [d for d in DISH_POOL if not _dish_violates_constraints(d, avoid_text)] or list(DISH_POOL)

        # 依預算與近期吃過軟排序
        def score_dish(d: dict[str, Any]) -> float:
            s = rng.uniform(0, 2.2)
            flags = set(d["flags"])
            if d["dish_name"] not in banned_names:
                s += 2.5
            if d["budget_max"] <= budget_cap:
                s += 2.0
            if mood_w in ("rainy", "storm", "cold") or apparent <= 17:
                if "soup" in flags or "hot" in flags:
                    s += 2.4
            elif mood_w == "hot" or apparent >= 29:
                if "cold" in flags or "light" in flags:
                    s += 2.5
            if user_mood == "tired" and "soft" in flags:
                s += 2.2
            if user_mood == "stressed" and ("spicy" in flags or "comfort" in flags):
                s += 2.1
            if appetite == "starving" and ("heavy" in flags or "hot" in flags):
                s += 1.6
            if appetite == "light" and "light" in flags:
                s += 2.2
            if appetite == "soup" and "soup" in flags:
                s += 2.5
            return s

        pool.sort(key=score_dish, reverse=True)
        # 避免重複選到同一道菜
        choice = next((d for d in pool if d["dish_name"] not in {p["dish_name"] for p in picked}), pool[0])

        cond = weather.get("condition_label", "多雲")
        if cat == "首選療癒":
            reason = f"體感 {apparent:.0f}°C 的{cond}，搭配你今天「{survey.get('mood_label', '想好好吃一頓')}」的狀態，來這道剛剛好。"
        elif cat == "清爽備案":
            reason = f"如果不想吃太厚重，這道在{cond}吃起來爽口好消化，負擔低又開胃。"
        else:
            reason = f"附近小吃或街邊就能快速買到，出餐快又不傷荷包，很符合今天的需求。"

        picked.append(
            {
                "dish_name": choice["dish_name"],
                "category": cat,
                "reason": reason,
                "search_keyword": choice["search_keyword"],
                "flavor_tags": list(choice["flavor_tags"]),
                "maps_search_url": f"https://www.google.com/maps/search/?api=1&query={quote(choice['search_keyword'])}",
            }
        )

    mood_open = {
        "tired": "今天感覺真的累了，先別費神挑，這幾道輕鬆吃就好。",
        "stressed": "壓力大的一天，吃點有存在感的料理換個心情。",
        "happy": "心情不錯配上今天的天氣，來點讓開心延續的組合。",
        "calm": "節奏剛剛好的一天，順著現在的體感溫度選一頓舒服的。",
        "blank": "腦袋放空沒關係，幫你直接配好三種不同感覺的台灣日常。",
    }.get(user_mood, "照現在的天氣跟你的狀態，先挑這三道給你參考。")

    opening_line = f"{weather.get('condition_label', '今天')}體感 {apparent:.0f}°C，{mood_open}"[:56]
    return {"opening_line": opening_line, "recommendations": picked}


# ==============================================================================
# HTTP Handler
# ==============================================================================
class DiningRequestHandler(BaseHTTPRequestHandler):
    server_version = "MoodBite/2.0"

    def log_message(self, fmt: str, *args: Any) -> None:
        print(f"[{dt.datetime.now().strftime('%H:%M:%S')}] {fmt % args}")

    def _send_json(self, status: int, data: dict[str, Any]) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(raw)

    def _read_json(self) -> dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length > 256 * 1024:
            raise ValueError("Payload 過大")
        if length == 0:
            return {}
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,DELETE,OPTIONS")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path == "/api/health":
            _, db_mode = get_store()
            self._send_json(
                200,
                {
                    "status": "ok",
                    "integrations": {
                        "open_meteo": True,
                        "gemini": bool(gemini_api_key()),
                        "gemini_model": _cfg("GEMINI_MODEL", GEMINI_MODEL),
                        "database": db_mode,
                    },
                },
            )
            return

        if path == "/api/weather":
            try:
                lat = float(qs.get("lat", [DEFAULT_COORDS["lat"]])[0])
                lng = float(qs.get("lng", [DEFAULT_COORDS["lng"]])[0])
                if not (-90 <= lat <= 90 and -180 <= lng <= 180):
                    raise ValueError("座標超出合法範圍")
                self._send_json(200, {"weather": fetch_weather(lat, lng)})
            except ValueError as exc:
                self._send_json(400, {"error_code": "INVALID_COORDS", "message": str(exc)})
            return

        if path.startswith("/api/user/"):
            user_id = path.split("/api/user/", 1)[1].strip("/")
            store, db_mode = get_store()
            user = store.get_user(user_id)
            if not user:
                self._send_json(404, {"error_code": "USER_NOT_FOUND", "message": "找不到此使用者"})
                return
            self._send_json(
                200,
                {
                    "user": user,
                    "preferences": store.list_preferences(user_id),
                    "dining_logs": store.list_dining_logs(user_id),
                    "database": db_mode,
                },
            )
            return

        self._serve_static(path)

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        try:
            body = self._read_json()
        except Exception:
            self._send_json(400, {"error_code": "INVALID_JSON", "message": "請求格式不是合法 JSON"})
            return

        try:
            if path == "/api/session":
                store, db_mode = get_store()
                user = store.get_or_create_user(user_id=body.get("user_id") or None, nickname=body.get("nickname") or None)
                self._send_json(
                    200,
                    {
                        "user": user,
                        "preferences": store.list_preferences(user["id"]),
                        "dining_logs": store.list_dining_logs(user["id"]),
                        "database": db_mode,
                    },
                )
                return

            if path == "/api/recommend":
                self._handle_recommend(body)
                return

            if path == "/api/preferences":
                store, _ = get_store()
                user_id = str(body.get("user_id", "")).strip()
                place_id = str(body.get("place_id", "")).strip()
                place_name = str(body.get("place_name", "")).strip()
                status = str(body.get("status", "")).strip()
                note = str(body.get("note", "")).strip()
                if not user_id or not place_id or not place_name:
                    self._send_json(400, {"error_code": "MISSING_FIELDS", "message": "缺少必要欄位"})
                    return
                pref = store.upsert_preference(user_id, place_id, place_name, status, note)
                self._send_json(200, {"preference": pref, "preferences": store.list_preferences(user_id)})
                return

            if path == "/api/dining-logs":
                store, _ = get_store()
                user_id = str(body.get("user_id", "")).strip()
                place_id = str(body.get("place_id", "")).strip()
                place_name = str(body.get("place_name", "")).strip()
                rating = body.get("rating")
                tag = str(body.get("tag", "")).strip()
                if not user_id or not place_id or not place_name:
                    self._send_json(400, {"error_code": "MISSING_FIELDS", "message": "缺少必要欄位"})
                    return
                log = store.add_dining_log(user_id, place_id, place_name, rating=rating, tag=tag)
                self._send_json(200, {"log": log, "dining_logs": store.list_dining_logs(user_id)})
                return

            self._send_json(404, {"error_code": "NOT_FOUND", "message": "找不到 API 路由"})
        except ValueError as exc:
            self._send_json(400, {"error_code": "BAD_REQUEST", "message": str(exc)})
        except Exception as exc:
            traceback.print_exc()
            self._send_json(500, {"error_code": "INTERNAL_ERROR", "message": f"伺服器錯誤：{type(exc).__name__}"})

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        store, _ = get_store()
        if parsed.path.startswith("/api/preferences/"):
            parts = parsed.path.split("/api/preferences/", 1)[1].split("/", 1)
            if len(parts) != 2:
                self._send_json(400, {"error_code": "BAD_REQUEST", "message": "路由格式錯誤"})
                return
            user_id, place_id = parts[0], parts[1]
            ok = store.delete_preference(user_id, place_id)
            self._send_json(200, {"deleted": ok, "preferences": store.list_preferences(user_id)})
            return

        if parsed.path.startswith("/api/dining-logs/"):
            log_id = parsed.path.split("/api/dining-logs/", 1)[1].strip("/")
            ok = store.delete_dining_log(log_id)
            self._send_json(200, {"deleted": ok})
            return

        self._send_json(404, {"error_code": "NOT_FOUND", "message": "找不到 API 路由"})

    def _handle_recommend(self, body: dict[str, Any]) -> None:
        t0 = time.time()
        lat = float(body.get("lat", DEFAULT_COORDS["lat"]))
        lng = float(body.get("lng", DEFAULT_COORDS["lng"]))
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("經緯度超出合法範圍")

        user_id = str(body.get("user_id", "")).strip() or "guest_local"
        shuffle_seed = int(body.get("shuffle_seed", 0))
        survey = body.get("survey", {}) if isinstance(body.get("survey"), dict) else {}

        # 1. 取得即時天氣
        weather = fetch_weather(lat, lng)

        # 2. 讀取使用者近期紀錄與黑名單（給 Gemini 避雷參考）
        store, db_mode = get_store()
        prefs = store.list_preferences(user_id)
        logs = store.list_dining_logs(user_id, limit=12)
        blacklist_dishes = [p["place_name"] for p in prefs if p.get("status") == "blacklist"]
        recent_dishes = [l["place_name"] for l in logs]

        # 3. 呼叫 Gemini（若未填金鑰或失敗則自動退回台灣在地規則備援）
        gemini_key = gemini_api_key()
        gemini_model = _cfg("GEMINI_MODEL", GEMINI_MODEL)
        notes: list[str] = []
        source = "rule-fallback"

        if gemini_key:
            try:
                ai_res = ask_gemini_for_dishes(
                    weather=weather,
                    survey=survey,
                    recent_dishes=recent_dishes,
                    blacklist_dishes=blacklist_dishes,
                    api_key=gemini_key,
                    model=gemini_model,
                    shuffle_seed=shuffle_seed,
                )
                source = f"gemini:{gemini_model}"
            except Exception as exc:
                notes.append(f"GEMINI_FALLBACK：Gemini 呼叫失敗（{type(exc).__name__}），已改用內建台灣在地飲食備援。")
                ai_res = fallback_dishes_by_rules(
                    weather=weather,
                    survey=survey,
                    recent_dishes=recent_dishes,
                    blacklist_dishes=blacklist_dishes,
                    shuffle_seed=shuffle_seed,
                )
        else:
            notes.append("尚未設定 GEMINI_KEY，目前顯示內建台灣在地規則備援。")
            ai_res = fallback_dishes_by_rules(
                weather=weather,
                survey=survey,
                recent_dishes=recent_dishes,
                blacklist_dishes=blacklist_dishes,
                shuffle_seed=shuffle_seed,
            )

        self._send_json(
            200,
            {
                "opening_line": ai_res["opening_line"],
                "recommendations": ai_res["recommendations"],
                "weather": weather,
                "meta": {
                    "ai_source": source,
                    "database": db_mode,
                    "latency_ms": int((time.time() - t0) * 1000),
                    "notes": notes,
                },
            },
        )

    def _serve_static(self, req_path: str) -> None:
        clean = "index.html" if req_path in ("/", "") else req_path.lstrip("/")
        target = (PUBLIC_DIR / clean).resolve()
        try:
            target.relative_to(PUBLIC_DIR.resolve())
        except ValueError:
            self._send_json(403, {"error_code": "FORBIDDEN", "message": "不允許的檔案路徑"})
            return
        if not target.is_file():
            target = PUBLIC_DIR / "index.html"
        if not target.is_file():
            self._send_json(404, {"error_code": "NOT_FOUND", "message": "找不到前端靜態檔案"})
            return
        mime, _ = mimetypes.guess_type(str(target))
        if target.suffix == ".js":
            mime = "application/javascript; charset=utf-8"
        elif target.suffix == ".css":
            mime = "text/css; charset=utf-8"
        elif target.suffix == ".html":
            mime = "text/html; charset=utf-8"
        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", mime or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(data)


def main() -> None:
    host = _cfg("SERVER_HOST", SERVER_HOST)
    port = int(_cfg("SERVER_PORT", str(SERVER_PORT)))
    server = ThreadingHTTPServer((host, port), DiningRequestHandler)
    print("=" * 64)
    print("  MoodBite｜覓食天氣（Gemini 飲食顧問版）已啟動")
    print(f"  開啟網址：http://{host}:{port}")
    print("-" * 64)
    print("  Open-Meteo 即時氣象 ：啟用（免 API Key）")
    print(f"  Gemini AI 推薦      ：{'已設定 (' + _cfg('GEMINI_MODEL', GEMINI_MODEL) + ')' if gemini_api_key() else '未設定（使用台灣在地規則備援）'}")
    print(f"  資料庫模式          ：{'Supabase 雲端 DB' if (_cfg('SUPABASE_URL', SUPABASE_URL) and _cfg('SUPABASE_SERVICE_ROLE_KEY', SUPABASE_SERVICE_ROLE_KEY)) else '本地 SQLite (data/dining.db)'}")
    print("=" * 64)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n伺服器已關閉。")
        server.server_close()


if __name__ == "__main__":
    main()
