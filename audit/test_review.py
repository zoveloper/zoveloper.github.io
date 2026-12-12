"""Behavioral checks for the most consequential reporting mistakes."""
import unittest
from run import connect

class ReviewTests(unittest.TestCase):
    def setUp(self):
        self.db=connect()
        self.addCleanup(self.db.close)

    def test_count_does_not_prove_coverage(self):
        row=self.db.execute("""SELECT COUNT(invoice), COUNT(DISTINCT meter),
            COUNT(DISTINCT CASE WHEN invoice IS NOT NULL THEN meter END),
            SUM(flag='Missing'),SUM(flag='Duplicate'), SUM(exposure)
            FROM review WHERE period='2026-11'""").fetchone()
        self.assertEqual(tuple(row),(48,48,46,2,2,419775))

    def test_reissued_bill_needs_review_but_no_stacking(self):
        # Possible replacement with a different amount from the first invoice.
        self.db.execute("UPDATE bills SET cents=200000 WHERE invoice='INV11069'")
        r=self.db.execute("SELECT flag,exposure FROM review WHERE invoice='INV11069'").fetchone()
        self.assertEqual(tuple(r),('Duplicate',200000))

    def test_undercharge_is_not_netted_against_overpayments(self):
        r=self.db.execute("""SELECT cents-expected,flag,exposure FROM review
                            WHERE invoice='INV11079'""").fetchone()
        self.assertEqual(tuple(r),(-14500,'Mismatch',0))

    def test_usage_boundary_and_missing_baseline(self):
        self.db.execute("UPDATE bills SET kwh=800 WHERE meter='M001' AND period='2025-01'")
        self.db.execute("""UPDATE bills SET kwh=1000,cents=12000+4200
                         WHERE meter='M001' AND period='2026-01'""")
        def flag():
            return self.db.execute("""SELECT flag FROM review
                   WHERE meter='M001' AND period='2026-01'""").fetchone()[0]
        self.assertEqual(flag(),'Usage')
        self.db.execute("DELETE FROM bills WHERE meter='M001' AND period='2025-01'")
        self.assertEqual(flag(),'Clear')

if __name__=='__main__':
    unittest.main()
