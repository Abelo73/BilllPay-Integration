import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))

import retention  # noqa: E402


def db_name(stamp: datetime) -> str:
    return f"db-{stamp.strftime('%Y%m%d-%H%M%S')}.dump.enc"


class DbRetentionTest(unittest.TestCase):
    def test_seven_daily_four_weekly_three_monthly(self):
        # One backup every day for 200 days, newest on the 2026-11-29 "today".
        end = datetime(2026, 11, 29, 3, 0, 0)
        stamps = [end - timedelta(days=d) for d in range(200)]
        keep = retention.select_db_keep(stamps, daily=7, weekly=4, monthly=3)
        # Daily: the 7 newest days. Weekly: 4 ISO weeks, the newest in each. Monthly: Nov, Oct, Sep.
        daily = {s for s in stamps if s.date() in {(end - timedelta(days=d)).date() for d in range(7)}}
        self.assertTrue(daily <= keep)
        self.assertIn(end, keep)
        # Oldest kept must be in the third most recent month (September 2026).
        self.assertEqual(min(keep).strftime("%Y-%m"), "2026-09")
        # Count by hand: 7 daily (23-29 Nov); weeks 44-46 add 3 more (8, 15, 22 Nov, the newest of each);
        # Oct and Sep add 2 more (31 Oct, 30 Sep). Total 12.
        self.assertEqual(len(keep), 12)

    def test_weekly_keeps_the_newest_per_week(self):
        # Three backups in one week, all older than the daily window.
        base = datetime(2026, 10, 1, 3, 0, 0)  # a Thursday
        stamps = [base, base + timedelta(hours=5), base + timedelta(hours=9)]
        keep = retention.select_db_keep(stamps, daily=0, weekly=1, monthly=0)
        self.assertEqual(keep, {base + timedelta(hours=9)})

    def test_empty(self):
        self.assertEqual(retention.select_db_keep([], 7, 4, 3), set())


class PlanTest(unittest.TestCase):
    def make_folder(self, names):
        d = tempfile.mkdtemp()
        for n in names:
            with open(os.path.join(d, n), "w") as f:
                f.write("x")
            with open(os.path.join(d, n + ".sha256"), "w") as f:
                f.write("x")
        return d

    def test_dry_run_plan_deletes_old_db_and_keeps_recent(self):
        end = datetime(2026, 11, 29, 3, 0, 0)
        names = [db_name(end - timedelta(days=d)) for d in range(120)]
        d = self.make_folder(names)
        keep, delete = retention.plan(d, 7, 4, 3, 4)
        self.assertIn(db_name(end), keep)
        self.assertIn(db_name(end) + ".sha256", keep)
        self.assertIn(db_name(end - timedelta(days=119)) + ".sha256", delete)
        # Dry run: nothing removed.
        self.assertEqual(len(os.listdir(d)), 240)

    def test_media_chains_are_removed_whole(self):
        full = lambda d: f"media-{d}-full.tar.gz.enc"  # noqa: E731
        incr = lambda d: f"media-{d}-incr.tar.gz.enc"  # noqa: E731
        names = []
        # Five weekly chains, each with two increments after its full.
        for week in range(5):
            start = datetime(2026, 10, 4) + timedelta(days=7 * week)
            names.append(full(start.strftime(retention.STAMP)))
            for k in (1, 2):
                names.append(incr((start + timedelta(days=k)).strftime(retention.STAMP)))
        d = self.make_folder(names)
        keep, delete = retention.plan(d, 7, 4, 3, 4)
        oldest_full = full(datetime(2026, 10, 4).strftime(retention.STAMP))
        self.assertIn(oldest_full + ".sha256", delete)
        self.assertIn(oldest_full, delete)
        # The newest four chains stay complete, increments included.
        for week in range(1, 5):
            start = datetime(2026, 10, 4) + timedelta(days=7 * week)
            self.assertIn(full(start.strftime(retention.STAMP)), keep)
            self.assertIn(incr((start + timedelta(days=1)).strftime(retention.STAMP)), keep)

    def test_tagged_pre_deploy_dumps_kept_30_days_then_pruned(self):
        now = datetime(2026, 11, 29, 3, 0, 0)
        recent = f"db-pre-deploy-{(now - timedelta(days=5)).strftime(retention.STAMP)}.dump.enc"
        old = f"db-pre-deploy-{(now - timedelta(days=45)).strftime(retention.STAMP)}.dump.enc"
        d = self.make_folder([recent, old])
        keep, delete = retention.plan(d, 0, 0, 0, 4, tagged_days=30, now=now)
        self.assertIn(recent, keep)
        self.assertIn(old, delete)
        self.assertIn(old + ".sha256", delete)

    def test_non_backup_files_are_never_touched(self):
        d = self.make_folder(["status.json", "notes.txt", db_name(datetime(2026, 11, 1, 3))])
        keep, delete = retention.plan(d, 1, 1, 1, 1)
        self.assertNotIn("status.json", delete)
        self.assertNotIn("notes.txt", delete)


if __name__ == "__main__":
    unittest.main()
