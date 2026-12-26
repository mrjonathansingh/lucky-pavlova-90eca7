import importlib.util
import json
import pathlib
import tempfile
import unittest
import zipfile
from unittest.mock import patch

spec=importlib.util.spec_from_file_location("catalog", pathlib.Path(__file__).parents[1]/"tools/frame-open-catalog.py")
C=importlib.util.module_from_spec(spec);spec.loader.exec_module(C)

def wd(id_,titles,refs=(),years=(),classification="anime-class"):
    return {"id":"wikidata:"+id_,"source":"wikidata","titles":list(titles),"refs":list(refs),"years":list(years),"classification":classification}

def madb(id_,titles,years=()):
    return {"id":"madb:"+id_,"source":"madb","titles":list(titles),"refs":[],"years":list(years),"classification":"TV"}

def legacy(title,year,ids=(),aliases=()):
    return {"title":title,"aliases":list(aliases),"year":year,"ids":list(ids),"sources":[]}

class OpenCatalogTests(unittest.TestCase):
    def test_wikidata_whitelist_and_evidence(self):
        def triple(kind,value):
            return {"item":{"value":"http://www.wikidata.org/entity/Q1024"},"kind":{"value":kind},"value":{"value":value}}
        data={"results":{"bindings":[triple("title:en","Example"),triple("title:ja","例"),triple("date:P577","2020-01-01T00:00:00Z"),triple("ref:P4086","42"),triple("ref:P7886","C123"),triple("classification","anime"),triple("poster","https://example.invalid/image"),triple("description","Do not import")]}}
        r=C.parse_wikidata(data,"sample","a"*64)[0]
        self.assertEqual(r["titles"],["Example","例"]);self.assertEqual(r["years"],[2020])
        self.assertEqual(r["refs"],["madb:C123","mal:42"])
        self.assertTrue(all(e["sourceRecord"].endswith("Q1024") and e["rightsStatus"]=="conditional-factual-field-review" for e in r["evidence"]))
        self.assertNotIn("poster",str(r));self.assertNotIn("Do not import",str(r))

    def test_madb_collections_only_and_sha(self):
        fixture={"@graph":[{"@id":C.MADB_BASE+"C123","@type":C.MADB_CLASS_NS+"AnimationTVRegularSeries","rdfs:label":{"@value":"例"},"schema:datePublished":"2024-01-01","schema:description":"Do not import","schema:image":"https://example.invalid/pic"}, {"@id":C.MADB_BASE+"M999","rdfs:label":"Episode one"}, {"@id":C.MADB_BASE+"C999","rdfs:label":"Unclassified collection"}, {"@id":C.MADB_BASE+"C1000","@type":C.MADB_CLASS_NS+"AnimationMovieSeries","rdfs:label":"Unrelated film collection"}]}
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp)/"sample.zip"
            with zipfile.ZipFile(p,"w") as z:z.writestr("fixture.json",json.dumps(fixture))
            with self.assertRaises(ValueError):C.parse_madb(p,"207")
            with patch.dict(C.MADB_ASSETS,{"207":("TV",C.sha256(p.read_bytes()))}):
                r=C.parse_madb(p,"207")
                self.assertEqual(len(r),1);self.assertEqual(r[0]["titles"],["例"])
                self.assertEqual(r[0]["years"],[2024]);self.assertNotIn("Do not import",str(r))

    def test_conservative_matching(self):
        rows=[legacy("Example",2020,["mal:16"],["例"]),legacy("Example",2021,["mal:17"]),legacy("Other",2019,["mal:18"]),legacy("Another",2018,["mal:19"])]
        # unique exact ref backed by alias survives a same-name remake; no guessed year
        records=[wd("Q1",["例"],["mal:16"],[2020]),madb("C1",["Other"],[2019]),wd("Q2",["Example"],[],[2021]),wd("Q3",["Other"],["mal:19"],[2019]),wd("Q4",["Another"],[],[2018],"external-id-candidate")]
        r=C.match_coverage(rows,records)
        self.assertEqual(r["matchedDistinctLegacyRows"],2)
        self.assertEqual(r["matchedBySource"],{"madb":1,"wikidata":1})
        self.assertFalse(r["commercialReleaseReady"])
        self.assertEqual(r["ambiguousIndependentRecords"],3)

    def test_collisions_and_confirmed_cross_links(self):
        rows=[legacy("Example",2020,["mal:16"])]
        records=[wd("Q1",["Example"],["mal:16","madb:C1"],[2020]),madb("C1",["Example"],[2020])]
        r=C.match_coverage(rows,records);self.assertEqual(r["confirmedCrossSourceLinks"],1);self.assertEqual(r["matchedDistinctLegacyRows"],1)
        r=C.match_coverage(rows,records+[wd("Q2",["Example"],["mal:16"],[2020])]);self.assertEqual(r["matchedDistinctLegacyRows"],0)
        r=C.match_coverage(rows,records+[madb("C1",["Other"],[2020])]);self.assertEqual(r["duplicateSourceIdentitiesExcluded"],1)
        self.assertEqual(r["confirmedCrossSourceLinks"],0)

    def test_no_fuzzy_match_and_deceptive_urls(self):
        self.assertNotEqual(C.norm_title("Example 2"),C.norm_title("Example"))
        self.assertEqual(C.norm_title(" Ｅｘａｍｐｌｅ "), "example")
        self.assertIsNone(C.madb_id("https://evil.example/id/C123"))
        self.assertEqual(C.legacy_refs({"sources":["https://myanimelist.net.evil.example/anime/16","https://user@myanimelist.net/anime/16"]}),set())

if __name__=="__main__":unittest.main()
