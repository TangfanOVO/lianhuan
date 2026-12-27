"""空间一批一批取：拼起来跟整份一条不差；筛选、关键词、挑日子、从某条看起都由后端挑。"""
import json
import sqlite3
import types
import unittest
from datetime import datetime, timedelta


class TestMomentsPage(unittest.TestCase):
    def setUp(self):
        from optional.homelife import routes as hl
        self.hl, self.old = hl, (hl._store, hl._say)
        db = sqlite3.connect(":memory:")
        db.row_factory = sqlite3.Row
        hl.bind(types.SimpleNamespace(db=db), None)
        t0 = datetime(2026, 1, 1, 12)
        for i in range(1, 126):          # 比老接口的 100 条上限多：老接口翻不到的也要取得到
            db.execute("INSERT INTO moments(author,content,ts) VALUES(?,?,?)",
                       ("me" if i % 5 == 0 else "ai", f"第{i}条" + (" Aurora" if i in (7, 90) else ""),
                        (t0 + timedelta(hours=10 * i)).timestamp()))
        db.execute("INSERT INTO moment_comments(mid,author,content,ts) VALUES(3,'me','aurora 在这儿',0)")
        db.commit()

    def tearDown(self):
        self.hl._store, self.hl._say = self.old

    def page(self, **a):
        return json.loads(self.hl.api_moments_page(**a).body)

    def walk(self, **a):
        out, after = [], 0
        while True:
            d = self.page(**dict(a, after=after))
            out += [m["id"] for m in d["items"]]
            if not d["more"]:
                self.assertEqual("", d["next"])
                return out
            after = int(d["next"])

    def test_batches_join_up_without_gaps(self):
        self.assertEqual(list(range(125, 0, -1)), self.walk())
        self.assertEqual(10, len(self.page()["items"]))
        self.assertEqual({"all": 125, "ai": 100, "me": 25, "cmt": 1}, self.page()["n"])

    def test_same_shape_as_the_old_route(self):
        old = json.loads(self.hl.api_moments().body)["items"]
        self.assertEqual(old[:10], self.page()["items"])

    def test_filters_and_keyword(self):
        self.assertEqual(list(range(125, 0, -5)), self.walk(who="me"))
        self.assertEqual([3], self.walk(who="cmt"))
        self.assertEqual([90, 7, 3], self.walk(q="aurora"), "不分大小写，底下的话也算")
        self.assertEqual(3, self.page(q="aurora")["n"]["all"])
        self.assertEqual([], self.walk(q="100%_没有"))

    def test_jump_by_day_and_by_post(self):
        days = json.loads(self.hl.api_moments_days().body)["days"]
        self.assertEqual(125, sum(days.values()))
        d = self.page(to="2026-01-20")
        self.assertEqual("2026-01-20", d["items"][0]["day"])
        self.assertEqual([42, 41, 40], [m["id"] for m in self.page(at=40)["items"]][:3])
        self.assertEqual([125, 124], [m["id"] for m in self.page(at=125)["items"]][:2])
        self.assertEqual([40], [m["id"] for m in self.page(id=40)["items"]])

    def test_odd_input_does_not_blow_up(self):
        self.assertEqual(10, len(self.page(to="2026-13-99", who="zz", limit=0)["items"]))
        self.assertEqual(30, len(self.page(limit=9999)["items"]))
        self.assertEqual([], self.page(at=99999)["items"])


if __name__ == "__main__":
    unittest.main()
