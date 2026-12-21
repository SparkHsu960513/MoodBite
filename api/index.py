"""Vercel Serverless Function entrypoint for MoodBite.

The local development server remains server.py. This adapter exposes the same
API routes to Vercel without starting a long-running HTTPServer process.
"""

from http.server import BaseHTTPRequestHandler
from typing import Any
from urllib.parse import parse_qs, urlparse
import json
import time
import traceback

import server


class handler(BaseHTTPRequestHandler):
    server_version = "MoodBite-Vercel/1.0"

    def log_message(self, fmt: str, *args: Any) -> None:
        return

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

    def _route(self) -> tuple[str, dict[str, list[str]]]:
        parsed = urlparse(self.path)
        query = parse_qs(parsed.query)
        route = query.get("route", [parsed.path])[0]
        if not route.startswith("/"):
            route = f"/{route}"
        return route.rstrip("/") or "/", query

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
        path, query = self._route()
        try:
            if path == "/api/health":
                _, db_mode = server.get_store()
                self._send_json(
                    200,
                    {
                        "status": "ok",
                        "integrations": {
                            "open_meteo": True,
                            "gemini": bool(server.gemini_api_key()),
                            "gemini_model": server._cfg("GEMINI_MODEL", server.GEMINI_MODEL),
                            "database": db_mode,
                        },
                    },
                )
                return

            if path == "/api/weather":
                lat = float(query.get("lat", [server.DEFAULT_COORDS["lat"]])[0])
                lng = float(query.get("lng", [server.DEFAULT_COORDS["lng"]])[0])
                if not (-90 <= lat <= 90 and -180 <= lng <= 180):
                    raise ValueError("座標超出合法範圍")
                self._send_json(200, {"weather": server.fetch_weather(lat, lng)})
                return

            if path.startswith("/api/user/"):
                user_id = path.split("/api/user/", 1)[1].strip("/")
                store, db_mode = server.get_store()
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

            self._send_json(404, {"error_code": "NOT_FOUND", "message": "找不到 API 路由"})
        except ValueError as exc:
            self._send_json(400, {"error_code": "INVALID_REQUEST", "message": str(exc)})
        except Exception as exc:
            traceback.print_exc()
            self._send_json(500, {"error_code": "INTERNAL_ERROR", "message": f"伺服器錯誤：{type(exc).__name__}"})

    def do_POST(self) -> None:
        path, _ = self._route()
        try:
            body = self._read_json()
        except Exception:
            self._send_json(400, {"error_code": "INVALID_JSON", "message": "請求格式不是合法 JSON"})
            return

        try:
            if path == "/api/session":
                store, db_mode = server.get_store()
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
                store, _ = server.get_store()
                user_id = str(body.get("user_id", "")).strip()
                place_id = str(body.get("place_id", "")).strip()
                place_name = str(body.get("place_name", "")).strip()
                status = str(body.get("status", "")).strip()
                note = str(body.get("note", "")).strip()
                if not user_id or not place_id or not place_name:
                    raise ValueError("缺少必要欄位")
                pref = store.upsert_preference(user_id, place_id, place_name, status, note)
                self._send_json(200, {"preference": pref, "preferences": store.list_preferences(user_id)})
                return

            if path == "/api/dining-logs":
                store, _ = server.get_store()
                user_id = str(body.get("user_id", "")).strip()
                place_id = str(body.get("place_id", "")).strip()
                place_name = str(body.get("place_name", "")).strip()
                if not user_id or not place_id or not place_name:
                    raise ValueError("缺少必要欄位")
                log = store.add_dining_log(
                    user_id,
                    place_id,
                    place_name,
                    rating=body.get("rating"),
                    tag=str(body.get("tag", "")).strip(),
                )
                self._send_json(200, {"log": log, "dining_logs": store.list_dining_logs(user_id)})
                return

            self._send_json(404, {"error_code": "NOT_FOUND", "message": "找不到 API 路由"})
        except ValueError as exc:
            self._send_json(400, {"error_code": "BAD_REQUEST", "message": str(exc)})
        except Exception as exc:
            traceback.print_exc()
            self._send_json(500, {"error_code": "INTERNAL_ERROR", "message": f"伺服器錯誤：{type(exc).__name__}"})

    def do_DELETE(self) -> None:
        path, _ = self._route()
        try:
            store, _ = server.get_store()
            if path.startswith("/api/preferences/"):
                parts = path.split("/api/preferences/", 1)[1].split("/", 1)
                if len(parts) != 2:
                    raise ValueError("路由格式錯誤")
                user_id, place_id = parts
                ok = store.delete_preference(user_id, place_id)
                self._send_json(200, {"deleted": ok, "preferences": store.list_preferences(user_id)})
                return

            if path.startswith("/api/dining-logs/"):
                log_id = path.split("/api/dining-logs/", 1)[1].strip("/")
                self._send_json(200, {"deleted": store.delete_dining_log(log_id)})
                return

            self._send_json(404, {"error_code": "NOT_FOUND", "message": "找不到 API 路由"})
        except ValueError as exc:
            self._send_json(400, {"error_code": "BAD_REQUEST", "message": str(exc)})
        except Exception as exc:
            traceback.print_exc()
            self._send_json(500, {"error_code": "INTERNAL_ERROR", "message": f"伺服器錯誤：{type(exc).__name__}"})

    def _handle_recommend(self, body: dict[str, Any]) -> None:
        started = time.time()
        lat = float(body.get("lat", server.DEFAULT_COORDS["lat"]))
        lng = float(body.get("lng", server.DEFAULT_COORDS["lng"]))
        if not (-90 <= lat <= 90 and -180 <= lng <= 180):
            raise ValueError("經緯度超出合法範圍")

        user_id = str(body.get("user_id", "")).strip() or "guest_vercel"
        shuffle_seed = int(body.get("shuffle_seed", 0))
        survey = body.get("survey", {}) if isinstance(body.get("survey"), dict) else {}
        weather = server.fetch_weather(lat, lng)
        store, db_mode = server.get_store()
        prefs = store.list_preferences(user_id)
        logs = store.list_dining_logs(user_id, limit=12)
        blacklist = [p["place_name"] for p in prefs if p.get("status") == "blacklist"]
        recent = [item["place_name"] for item in logs]
        api_key = server.gemini_api_key()
        model = server._cfg("GEMINI_MODEL", server.GEMINI_MODEL)
        notes: list[str] = []
        source = "rule-fallback"

        if api_key:
            try:
                result = server.ask_gemini_for_dishes(weather, survey, recent, blacklist, api_key, model, shuffle_seed)
                source = f"gemini:{model}"
            except Exception as exc:
                notes.append(f"GEMINI_FALLBACK：{type(exc).__name__}")
                result = server.fallback_dishes_by_rules(weather, survey, recent, blacklist, shuffle_seed)
        else:
            notes.append("尚未設定 GEMINI_KEY，目前使用內建台灣在地規則備援。")
            result = server.fallback_dishes_by_rules(weather, survey, recent, blacklist, shuffle_seed)

        self._send_json(
            200,
            {
                **result,
                "weather": weather,
                "meta": {
                    "ai_source": source,
                    "database": db_mode,
                    "latency_ms": int((time.time() - started) * 1000),
                    "notes": notes,
                },
            },
        )
