#!/usr/bin/env python3
"""Assess official Bangumi archive *potential* coverage. No data export.
Only public anime-subject facts are inspected; archive use remains conditional
on licensing/platform terms and a specific commercial deployment review.
"""
import argparse
import collections
import hashlib
import importlib.util
import json
import pathlib
import re
import zipfile
import urllib.parse

spec=importlib.util.spec_from_file_location("frame_open_catalog",pathlib.Path(__file__).with_name("frame-open-catalog.py"))
C=importlib.util.module_from_spec(spec);spec.loader.exec_module(C)
review_spec=importlib.util.spec_from_file_location("frame_catalog_review",pathlib.Path(__file__).with_name("frame-catalog-review-1509.py"))
R=importlib.util.module_from_spec(review_spec);review_spec.loader.exec_module(R)

ARCHIVE_FILE="dump-2026-12-22.210341Z.zip"
ARCHIVE_URL="https://github.com/bangumi/Archive/releases/download/archive/"+ARCHIVE_FILE
ARCHIVE_SHA="a1f1b5bbaf14646d9d36e6b184608dc23d4fa165820d57c08fb890dbae503029"
ARCHIVE_SIZE=475217490
TERMS="https://bgm.tv/about/copyright"
LICENSE="https://creativecommons.org/licenses/by-sa/3.0/"
# From the official bangumi/common subject_platforms.yml; documented names
# and integer keys only. Short film/other/animated comics don't map cleanly.
PLATFORMS={1:"TV",2:"OVA",3:"MOVIE",5:"ONA","TV":"TV","tv":"TV","OVA":"OVA","ova":"OVA","movie":"MOVIE","Movie":"MOVIE","剧场版":"MOVIE","劇場版":"MOVIE","WEB":"ONA","web":"ONA"}
MAX_SUBJECT_BYTES=2*1024*1024*1024
MAX_LINE=2*1024*1024
ALIAS_FIELD=re.compile(r"^\s*\|(?:别名|別名)\s*=\s*(\{[^}]{0,12000}\}|[^\r\n]{0,400})",re.M)
LINK_FIELD=re.compile(r"^\s*\|(?:链接|連結|鏈接)\s*=\s*(\{[^}]{0,12000}\}|[^\r\n]{0,400})",re.M)
BRACKET=re.compile(r"\[([^\[\]\r\n]{1,400})\]")
# Only factual alias values, never descriptions, prose, personal information
# or arbitrary strings from other fields. Labels from the public wiki template.
ALIAS_LABELS={"英文名","英语名","英語名","英文","英語","日文名","日语名","日語名","日文","罗马字","羅馬字","罗马音","羅馬音","第二中文名","中文名","其他名称","其他名稱","en","ja","english","romanized","romaji"}
URI=re.compile(r"https?://[^\s\[\]{}<>|\"']+")

def digest_file(path):
    h=hashlib.sha256()
    with open(path,"rb") as f:
        for chunk in iter(lambda:f.read(1024*1024),b""):h.update(chunk)
    return h.hexdigest()

def alias_values(infobox):
    if not isinstance(infobox,str):return []
    result=set()
    for m in ALIAS_FIELD.finditer(infobox):
        raw=m.group(1).strip()
        if raw.startswith("{"):
            for part in BRACKET.findall(raw):
                label,sep,value=part.partition("|")
                if sep and label.strip().casefold() not in ALIAS_LABELS:continue
                value=value if sep else label
                if candidate:=C.title_value(value):
                    if not any(x in candidate for x in ("[[","]]", "{{","}}","<",">","http:","https:")):result.add(candidate)
        elif raw and not any(x in raw for x in ("[","]","{","}","<",">","|")):
            if candidate:=C.title_value(raw):result.add(candidate)
    return sorted(result)

def link_refs(infobox):
    # Explicit community-authored information-site cross-references, used for
    # matching only. Never retrieve linked websites or import their content.
    if not isinstance(infobox,str):return []
    links=[]
    for m in LINK_FIELD.finditer(infobox):
        links.extend(u.rstrip("),;") for u in URI.findall(m.group(1)))
    cleaned=[]
    for link in links:
        try:
            u=urllib.parse.urlsplit(link)
            if u.scheme not in ("http","https") or u.username or u.password or u.port:continue
            # Provider detail URLs commonly carry a readable slug. Use only
            # their exact known host and numeric identity component.
            if u.hostname in ("myanimelist.net","anilist.co") and (m:=re.fullmatch(r"/anime/([1-9][0-9]{0,14})(?:/[^/]+)?/?",u.path)):
                cleaned.append("https://"+u.hostname+"/anime/"+m[1])
            else:cleaned.append(re.sub(r"^http:","https:",link))
        except ValueError:continue
    return sorted(C.legacy_refs({"sources":cleaned}))

def archive_record(row):
    if not isinstance(row,dict) or type(row.get("type")) is not int or row["type"]!=2:return None,"non-anime"
    if row.get("nsfw") is not False:return None,"adult-or-unknown"
    id_=row.get("id")
    if type(id_) is not int or not 0<id_<10**12:return None,"invalid-id"
    names={v for key in ("name","name_cn") if (v:=C.title_value(row.get(key)))}
    if not names:return None,"no-title"
    raw=row.get("infobox")
    names.update(alias_values(raw))
    year=C.year_value(row.get("date"))
    platform=row.get("platform")
    kind=PLATFORMS.get(platform) if type(platform) in (int,str) else None
    refs=link_refs(raw)
    # Unknown formats may only match via corroborated exact references,
    # preserving the gate for records where TV/movie/season identity is unclear.
    return {"id":"bangumi-archive:"+str(id_),"source":"bangumi-archive",
            "sourceRecord":"https://bgm.tv/subject/"+str(id_),
            "titles":sorted(names),"years":[year] if year else [],
            "refs":refs,"classification":"bangumi-archive:"+kind if kind else "external-id-candidate",
            "rightsStatus":"commercial-platform-review-pending"},None

def parse_archive(path):
    path=pathlib.Path(path)
    if path.stat().st_size!=ARCHIVE_SIZE or digest_file(path)!=ARCHIVE_SHA:
        raise ValueError("Pinned archive size/checksum mismatch")
    counts=collections.Counter(); rows=[]
    with zipfile.ZipFile(path) as z:
        # Inspect only the published wiki subject file, not relation/person,
        # character, episode, account, user or other files in the archive.
        infos=[i for i in z.infolist() if not i.is_dir() and pathlib.PurePosixPath(i.filename).name in {"subject.jsonlines","subject.jsonl"}]
        if len(infos)!=1 or infos[0].file_size>MAX_SUBJECT_BYTES:
            raise ValueError("Unexpected subject archive member")
        with z.open(infos[0]) as f:
            for line in f:
                if len(line)>MAX_LINE:raise ValueError("Oversized subject row")
                if not line.strip():continue
                row=json.loads(line)
                record,reason=archive_record(row)
                counts["allSubjectRows"]+=1
                if isinstance(row,dict) and type(row.get("type")) is int and row["type"]==2:counts["animeSubjectRows"]+=1
                if record:
                    counts["nonAdultValidAnimeSubjectRows"]+=1
                    if record["years"]:counts["withKnownReleaseYear"]+=1
                    if record["classification"]!="external-id-candidate":counts["withRecognizedPlatform"]+=1
                    if record["refs"]:counts["withExplicitSupportedCrossReference"]+=1
                    rows.append(record)
                elif reason:counts["excluded:"+reason]+=1
    if len(rows)<10000:raise ValueError("Archive candidate inventory unexpectedly incomplete")
    return rows,dict(counts)

def previous_sources():
    # Read directly from the pinned sources; never scrape or republish the
    # archive or existing application catalog.
    import tempfile
    records=[]
    with tempfile.TemporaryDirectory() as tmp:
        for category,(_,digest) in C.MADB_ASSETS.items():
            file="metadata"+category+"_json.zip";p=pathlib.Path(tmp)/file
            p.write_bytes(C.fetch("https://github.com/mediaarts-db/dataset/releases/download/"+C.MADB_RELEASE+"/"+file,"application/zip",12*1024*1024))
            records.extend(C.parse_madb(p,category))
        raw=C.fetch(C.BD_DOWNLOAD,"application/octet-stream",C.BD_SIZE+1)
        data,_=C.load_bangumi_data(raw);records.extend(data)
    return records

def combined_audit(legacy,open_records,archive_records):
    existing=C.match_coverage(legacy,open_records)
    archive=C.match_coverage(legacy,archive_records)
    strict={}
    combined=C.match_coverage(legacy,open_records+archive_records,private_details=strict)
    return {"reviewTier":R.review_candidates(C,legacy,archive_records,strict),
            "archiveCatalogInventory":R.inventory(archive_records),
            "openSourceMatchedBeforeArchive":existing["matchedDistinctLegacyRows"],
            "archiveOnlyMatched":archive["matchedDistinctLegacyRows"],
            "combinedPotentialMatchedDistinct":combined["matchedDistinctLegacyRows"],
            "additionalPotentialMatchedRows":combined["matchedDistinctLegacyRows"]-existing["matchedDistinctLegacyRows"],
            "combinedPotentialCoveragePercent":combined["matchedPercent"],
            "legacyRecords":len(legacy),"sourceCounts":combined["matchedBySource"],
            "exclusiveMatchedBySource":combined["exclusiveMatchedRowsBySource"],
            "overlap":combined["matchedSourceOverlap"],"releaseEraCoverage":combined["coverageByReleaseEra"],
            "archiveSourceMatchMethods":archive["matchedMethodsBySource"].get("bangumi-archive",{}),
            "archiveAmbiguousCandidates":archive["ambiguousIndependentRecords"],
            "archiveUnmatchedCandidates":archive["unmatchedIndependentRecords"],
            "archiveTerms":TERMS,"archiveLicenseNotice":LICENSE,
            "archiveCommercialApproval":"pending explicit review of developer restrictions and field-specific rights",
            "commerciallyApprovedRows":0,"commercialReleaseReady":False,
            "note":"The archive is public wiki data and subject IDs are not unique anime works; cross-source links are candidate associations. No dataset is published or tracker ID changed."}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--legacy",required=True);p.add_argument("--archive",required=True)
    a=p.parse_args(); legacy=C.read_json(a.legacy)
    if legacy.get("snapshot")!="2026-49" or legacy.get("sourceSHA256")!=C.LEGACY_SHA or len(legacy.get("rows",[]))!=38684:
        raise ValueError("Unexpected comparison snapshot")
    archive,counts=parse_archive(a.archive)
    report=combined_audit(legacy["rows"],previous_sources(),archive)
    report["archiveInventory"]=counts;report["archiveVersion"]=ARCHIVE_FILE;report["archiveSHA256"]=ARCHIVE_SHA
    # Public CI output is exclusively counts, source metadata, and status:
    # never print imported titles, individual records, or raw archive data.
    print(json.dumps(report,indent=2,ensure_ascii=False,sort_keys=True))
if __name__=="__main__":main()
