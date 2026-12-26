import importlib.util,pathlib,unittest
spec=importlib.util.spec_from_file_location("archive",pathlib.Path(__file__).parents[1]/"tools/frame-bangumi-archive-audit.py")
A=importlib.util.module_from_spec(spec);spec.loader.exec_module(A)
R=A.R;C=A.C

def lr(title,year=2024,fmt="TV",aliases=()):
    return {"title":title,"year":year,"type":fmt,"aliases":list(aliases),"ids":[],"sources":[]}
def ar(id_,title,year=2024,fmt="TV",aliases=(),refs=()):
    return {"id":"bangumi-archive:"+str(id_),"source":"bangumi-archive","titles":[title,*aliases],"years":[year] if year else [],"classification":"bangumi-archive:"+fmt if fmt else "external-id-candidate","refs":list(refs)}
def result(rows,records):
    details={};old=C.match_coverage(rows,records,private_details=details)
    assert old==C.match_coverage(rows,records)
    return R.review_candidates(C,rows,records,details)

class ReviewTests(unittest.TestCase):
    def test_normalization_separate(self):
        self.assertEqual(R.guarded_key("Café: The Quest"),R.guarded_key("Cafe The-Quest"))
        r=result([lr("Cafe The-Quest")],[ar(1,"Café: The Quest")])
        self.assertEqual(r["strictMatchedLegacyRows"],0);self.assertEqual(r["additionalReviewOnlyRows"],1)
        self.assertFalse(r["commercialReleaseReady"]);self.assertEqual(r["commerciallyApprovedRows"],0)
    def test_different_year_remake(self):
        r=result([lr("Legacy Hero",2010),lr("Legacy Hero",2024)],[ar(1,"Legacy Hero")])
        self.assertEqual(r["additionalReviewOnlyRows"],1)
        r=result([lr("Legacy Hero",2023),lr("Legacy Hero",2024)],[ar(1,"Legacy Hero")])
        self.assertEqual(r["additionalReviewOnlyRows"],0)
    def test_adjacent_year_requires_two_aliases(self):
        a=ar(1,"Legacy Hero",2023,aliases=["Legend Warrior"])
        self.assertEqual(result([lr("Legacy Hero")],[a])["additionalReviewOnlyRows"],0)
        self.assertEqual(result([lr("Legacy Hero",aliases=["Legend Warrior"])],[a])["additionalReviewOnlyRows"],1)
    def test_format_unknown_or_conflict(self):
        for a in [ar(1,"Café Quest",fmt="MOVIE"),ar(1,"Café Quest",fmt=None),ar(1,"Café Quest",year=None),ar(1,"Café Quest",refs=["mal:123"])]:
            self.assertEqual(result([lr("Cafe Quest")],[a])["additionalReviewOnlyRows"],0)
    def test_assigned_and_collision(self):
        a=ar(1,"Café Quest");b=ar(2,"Cafe Quest")
        self.assertEqual(result([lr("Cafe Quest")],[a,b])["additionalReviewOnlyRows"],0)
        self.assertEqual(result([lr("Cafe-Quest")],[a,b])["additionalReviewOnlyRows"],0)
        one=result([lr("Cafe Quest")],[b])
        self.assertEqual(one["strictMatchedLegacyRows"],1);self.assertEqual(one["additionalReviewOnlyRows"],0)
    def test_protect_numbers_symbols_and_kana(self):
        for a,b in [("Series Story 2","Series Story 3"),("Series Story +","Series Story"),("かがやきの月","かかやきの月")]:
            self.assertNotEqual(R.guarded_key(a),R.guarded_key(b))
        self.assertFalse(R.guarded_key("ABC"))
    def test_inventory_no_unproven_dedup(self):
        data=[ar(1,"Café Quest"),ar(2,"Cafe Quest"),ar(3,"Other Hero",year=None),ar(4,"Another Hero")]
        r=R.inventory(data)
        self.assertEqual(r["distinctSourceSubjects"],4)
        self.assertEqual(r["withYearAndFormatSharedTitleReviewFlag"],2)
        self.assertEqual(r["withYearAndFormatNoSharedTitleFlag"],1)
        self.assertEqual(r["missingYearOrFormat"],1)
if __name__=="__main__":unittest.main()
