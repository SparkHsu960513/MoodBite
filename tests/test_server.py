#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""覓食天氣 MoodBite（Gemini 飲食顧問版）— 單元與整合測試"""

import json
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

import server  # noqa: E402


class TestCoreLogic(unittest.TestCase):
    def test_weather_mood_classification(self):
        self.assertEqual(server.classify_weather_mood(95, 26, 2.0, 1)["mood"], "storm")
        self.assertEqual(server.classify_weather_mood(61, 22, 1.5, 1)["mood"], "rainy")
        self.assertEqual(server.classify_weather_mood(0, 33, 0.0, 1)["mood"], "hot")
        self.assertEqual(server.classify_weather_mood(0, 12, 0.0, 1)["mood"], "cold")
        self.assertEqual(server.classify_weather_mood(0, 22, 0.0, 0)["mood"], "night")
        self.assertEqual(server.classify_weather_mood(3, 22, 0.0, 1)["mood"], "cloudy")
        self.assertEqual(server.classify_weather_mood(0, 24, 0.0, 1)["mood"], "sunny")

    def test_fallback_schema_and_strict_avoidance(self):
        weather = {"apparent_temp_c": 14.0, "mood": "rainy", "condition_label": "下雨天"}
        survey = {
            "mood_id": "tired",
            "mood_label": "快沒電／累了",
            "appetite_id": "soup",
            "appetite_label": "想喝點熱湯暖胃",
            "budget_id": "daily",
            "budget_label": "日常剛好 $100–200",
            "avoid_tags": ["不吃辣", "不吃牛", "不吃海鮮", "昨天剛吃過炸物"],
            "extra_note": "不想咬太硬",
        }
        res = server.fallback_dishes_by_rules(weather, survey, recent_dishes=[], blacklist_dishes=[])
        self.assertIn("opening_line", res)
        self.assertTrue(len(res["opening_line"]) >= 5)
        self.assertEqual(len(res["recommendations"]), 3)
        cats = [r["category"] for r in res["recommendations"]]
        self.assertEqual(cats, ["首選療癒", "清爽備案", "快速省錢"])
        for item in res["recommendations"]:
            for key in ("dish_name", "category", "reason", "search_keyword", "flavor_tags", "maps_search_url"):
                self.assertIn(key, item)
            self.assertNotIn("辣", item["dish_name"])
            self.assertNotIn("牛", item["dish_name"])
            self.assertNotIn("豬排", item["dish_name"])
            self.assertNotIn("蛤蜊", item["dish_name"])
            self.assertNotIn("鮭魚", item["dish_name"])

    def test_normalize_ai_response_supports_dynamic_card_count(self):
        # 驗證無論 Gemini 回傳 5 張或 2 張卡片，後端都能正確解析保留
        raw_5 = {
            "opening_line": "雨天冷冷的，挑五種方向讓你滑滑看。",
            "recommendations": [
                {
                    "dish_name": f"料理 {i}",
                    "category": "首選療癒",
                    "reason": "暖胃又好入口。",
                    "search_keyword": f"關鍵字{i}",
                    "flavor_tags": ["暖胃", "順口", "平價"],
                }
                for i in range(1, 6)
            ],
        }
        norm = server._normalize_ai_response(raw_5)
        self.assertEqual(len(norm["recommendations"]), 5)
        self.assertTrue(norm["recommendations"][0]["maps_search_url"].startswith("https://www.google.com/maps/search/"))

    def test_strip_json_fences(self):
        fenced = '```json\n{"opening_line":"hi","recommendations":[]}\n```'
        self.assertEqual(server._strip_json_fences(fenced), '{"opening_line":"hi","recommendations":[]}')


class TestHTTPIntegration(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_store = server.LOCAL_STORE
        server.LOCAL_STORE = server.LocalStore(Path(self.tmp.name) / "test.db")
        self.httpd = server.ThreadingHTTPServer(("127.0.0.1", 0), server.DiningRequestHandler)
        self.port = self.httpd.server_address[1]
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.httpd.shutdown()
        self.httpd.server_close()
        server.LOCAL_STORE.close()
        server.LOCAL_STORE = self.orig_store
        self.tmp.cleanup()

    def _req(self, path, method="GET", body=None):
        data = json.dumps(body).encode("utf-8") if body is not None else None
        headers = {"Content-Type": "application/json"} if body is not None else {}
        req = Request(f"http://127.0.0.1:{self.port}{path}", data=data, headers=headers, method=method)
        with urlopen(req, timeout=10) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))

    def test_full_flow_and_no_google_places_key(self):
        code, health = self._req("/api/health")
        self.assertEqual(code, 200)
        self.assertNotIn("google_places", health["integrations"])
        self.assertNotIn("GEMINI_API_KEY", json.dumps(health))

        code, sess = self._req("/api/session", "POST", {"nickname": "小太陽"})
        self.assertEqual(code, 200)
        uid = sess["user"]["id"]

        code, rec = self._req(
            "/api/recommend",
            "POST",
            {
                "user_id": uid,
                "lat": 25.034,
                "lng": 121.564,
                "survey": {
                    "location_label": "台北信義",
                    "mood_id": "stressed",
                    "mood_label": "壓力大／想發洩",
                    "appetite_id": "starving",
                    "appetite_label": "超餓／想吃飽",
                    "budget_id": "daily",
                    "budget_label": "日常剛好 $100–200",
                    "avoid_tags": ["不吃牛"],
                    "extra_note": "今天不想啃骨頭",
                },
            },
        )
        self.assertEqual(code, 200)
        self.assertIn("opening_line", rec)
        self.assertEqual(len(rec["recommendations"]), 3)

    def test_static_assets(self):
        for route, marker in [
            ("/", "cardTrack"),
            ("/styles.css", "dish-card"),
            ("/js/weatherScene.js", "WeatherScene"),
            ("/js/app.js", "QUIZ_STEPS"),
        ]:
            with urlopen(f"http://127.0.0.1:{self.port}{route}", timeout=10) as resp:
                self.assertEqual(resp.status, 200)
                self.assertIn(marker, resp.read().decode("utf-8"))


if __name__ == "__main__":
    unittest.main(verbosity=2)
