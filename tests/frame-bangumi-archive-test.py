import importlib.util
import json
import pathlib
import tempfile
import unittest
import zipfile
from unittest.mock import patch

spec=importlib.util.spec_from_file_location("archive",pathlib.Path(__file__).parents[1]/"tools/frame-bangumi-archive-audit.py")
A=importlib.util.module_from_spec(spec);spec.loader.exec_module(A)

def row(id_=42,**add):
    return {"id":id_,"type":2,"nsfw":False,"name":"例","name_cn":"示例","date":"2024-01-01","platform":"TV","infobox":"{{Infobox animanga/TVAnime\n|别名={\n[英文名|Example]\n[罗马字|Rei]\n[未知字段|Do not import]\n}\n|链接={\n[MAL|https://myanimelist.net/anime/16/example_slug]\n[Fake|https://myanimelist.net.evil.net/anime/29]\n}\n|官方网站=https://example.invalid\n|导演=Private irrelevant field\n}}","summary":"No synopsis",**add}

class TestArchive(unittest.TestCase):
    def test_facts_only(self):
        r,reason=A.archive_record(row())
        self.assertIsNone(reason);self.assertEqual(r["titles"],["Example","Rei","例","示例"])
        self.assertEqual(r["refs"],["mal:16"]);self.assertEqual(r["classification"],"bangumi-archive:TV")
        self.assertEqual(r["rightsStatus"],"commercial-platform-review-pending")
        for bad in ("Private irrelevant field","example.invalid","No synopsis","Do not import","evil.net"):self.assertNotIn(bad,str(r))
    def test_exclusions_fail_closed(self):
        for changes in ({"nsfw":True},{"nsfw":None},{"type":1},{"id":False}):
            x=row();x.update(changes)
            record,_=A.archive_record(x);self.assertIsNone(record)
    def test_format_conflict_excluded(self):
        rec,_=A.archive_record(row())
        legacy=[{"title":"Example","aliases":[],"year":2024,"ids":["mal:16"],"sources":[],"type":"MOVIE"}]
        self.assertEqual(A.C.match_coverage(legacy,[rec])["matchedDistinctLegacyRows"],0)
        legacy[0]["type"]="TV";self.assertEqual(A.C.match_coverage(legacy,[rec])["matchedDistinctLegacyRows"],1)
        r=A.combined_audit(legacy,[],[rec]);self.assertEqual(r["additionalPotentialMatchedRows"],1)
        self.assertFalse(r["commercialReleaseReady"]);self.assertEqual(r["commerciallyApprovedRows"],0)
    def test_zip_integrity_and_only_subject_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=pathlib.Path(tmp)/"fixture.zip"
            with zipfile.ZipFile(p,"w") as z:
                z.writestr("subject.jsonlines",json.dumps(row())+"\n")
                z.writestr("user.jsonlines","not accessed")
            with self.assertRaises(ValueError):A.parse_archive(p)
            with patch.object(A,"ARCHIVE_SIZE",p.stat().st_size),patch.object(A,"ARCHIVE_SHA",A.digest_file(p)):
                # Fixture is deliberately smaller than full-archive threshold.
                with self.assertRaisesRegex(ValueError,"unexpectedly incomplete"):A.parse_archive(p)

if __name__=="__main__":unittest.main()
