"""Vercel-only Gemini proxy. The API key stays in the Vercel environment."""

from http.server import BaseHTTPRequestHandler
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import json
import os


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        api_key = os.environ.get("GEMINI_KEY", "").strip()
        if not api_key:
            return self._send(503, {"message": "Vercel 尚未設定 GEMINI_KEY"})

        try:
            length = min(int(self.headers.get("Content-Length", "0")), 64_000)
            payload = json.loads(self.rfile.read(length) or b"{}")
            prompt = {
                "weather": payload.get("weather", {}),
                "survey": payload.get("survey", {}),
                "recentDishes": payload.get("recentDishes", []),
                "shuffleSeed": payload.get("shuffleSeed", 0),
            }
            body = {
                "systemInstruction": {"parts": [{"text": (
                    "你是台灣在地飲食顧問。依心情、食量、預算、避吃條件與天氣推薦三道台灣常見餐點。"
                    "嚴格遵守飲食限制，分別提供首選療癒、清爽備案、快速省錢。只輸出 JSON。"
                )}]},
                "contents": [{"role": "user", "parts": [{"text": json.dumps(prompt, ensure_ascii=False)}]}],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "responseSchema": {
                        "type": "OBJECT", "required": ["opening_line", "recommendations"],
                        "properties": {
                            "opening_line": {"type": "STRING"},
                            "recommendations": {"type": "ARRAY", "items": {
                                "type": "OBJECT",
                                "required": ["dish_name", "category", "reason", "search_keyword", "flavor_tags"],
                                "properties": {
                                    "dish_name": {"type": "STRING"}, "category": {"type": "STRING"},
                                    "reason": {"type": "STRING"}, "search_keyword": {"type": "STRING"},
                                    "flavor_tags": {"type": "ARRAY", "items": {"type": "STRING"}},
                                },
                            }},
                        },
                    },
                },
            }
            request = Request(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
                data=json.dumps(body).encode(),
                headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
                method="POST",
            )
            with urlopen(request, timeout=25) as response:
                result = json.loads(response.read())
            text = "".join(part.get("text", "") for part in result["candidates"][0]["content"]["parts"])
            return self._send(200, json.loads(text))
        except HTTPError as error:
            detail = error.read().decode("utf-8", "replace")
            try:
                message = json.loads(detail).get("error", {}).get("message", "Gemini API 錯誤")
            except json.JSONDecodeError:
                message = "Gemini API 請求失敗"
            return self._send(error.code, {"message": message})
        except (ValueError, KeyError, IndexError, URLError, TimeoutError) as error:
            return self._send(502, {"message": f"Gemini 請求失敗：{type(error).__name__}"})

    def _send(self, status, data):
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(raw)
