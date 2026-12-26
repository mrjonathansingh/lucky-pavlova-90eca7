#!/usr/bin/env python3
"""Development-only independent catalog importer and coverage audit.
No user records, descriptions, images, external provider content, or publication.
"""
import argparse
import collections
import datetime
import hashlib
import json
import pathlib
import re
import unicodedata
import urllib.parse
import urllib.request
import zipfile

MADB_RELEASE = "1.2.23"
MADB_BASE = "https://mediaarts-db.artmuseums.go.jp/id/"
MADB_SOURCE = "https://github.com/mediaarts-db/dataset/releases/tag/" + MADB_RELEASE
MADB_TERMS = "https://mediag.bunka.go.jp/madb_lab/user_terms/"
MADB_ASSETS = {
    "207": ("TV", "329af44cd6ae30650d5302a15a96cacc812ae55b3a3b63686066e37e054b8129"),
    "208": ("SPECIAL", "69981964e0077186a2dbc615be000521851a0329c194a8914cdbca8b437bb618"),
    "209": ("VIDEO_COLLECTION", "5ae44b1bb76e613606c97cf4538f77524cc24493dafdaefef276ed5b79ada08c"),
    "210": ("MOVIE_COLLECTION", "7f02171ff504be469e88fd8ea88d4159db2a0ec3f2e8d057fde3bb7c653ee045"),
}
WD_ENDPOINT = "https://query.wikidata.org/sparql"
WD_TERMS = "https://www.wikidata.org/wiki/Wikidata:Copyright"
WD_ID_LINK = "https://www.wikidata.org/wiki/"
# Each mapping is a structured Wikidata assertion, NOT a license to retrieve
# provider material. The external URLs are used only for local match evidence.
WD_PROPERTIES = {
    "P4086": "mal", "P8729": "ani", "P5646": "anidb", "P11495": "kitsu",
    "P12477": "anisearch", "P12489": "livechart", "P1985": "ann",
    "P11349": "ap", "P6368": "madb", "P7886": "madb",
}
WD_CANDIDATE_PROPERTIES = list(WD_PROPERTIES)[:8] + ["P6368"]
WD_QUERY = """PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
SELECT DISTINCT ?item ?kind ?value WHERE {
  { SELECT DISTINCT ?item WHERE {
    { ?item wdt:P31/wdt:P279* wd:Q1107 . }
    UNION { VALUES ?idProperty { """ + " ".join("wdt:"+p for p in WD_CANDIDATE_PROPERTIES) + """ } ?item ?idProperty ?identifier . }
  } }
  { ?item rdfs:label ?value . FILTER(LANG(?value) IN ("en","ja")) BIND(CONCAT("title:",LANG(?value)) AS ?kind) }
  UNION { ?item wdt:P1476 ?value . FILTER(LANG(?value) IN ("en","ja","")) BIND("title:original" AS ?kind) }
  UNION { ?item wdt:P577 ?value . BIND("date:P577" AS ?kind) }
  UNION { ?item wdt:P580 ?value . BIND("date:P580" AS ?kind) }
  UNION { ?item wdt:P31/wdt:P279* wd:Q1107 . BIND("classification" AS ?kind) BIND("anime" AS ?value) }
  UNION { VALUES (?p ?kind) { """ + " ".join('(wdt:'+p+' "ref:'+p+'")' for p,k in WD_PROPERTIES.items()) + """ } ?item ?p ?value . }
}"""
MAX_DOWNLOAD = 48 * 1024 * 1024
MAX_ZIP_UNCOMPRESSED = 160 * 1024 * 1024
LEGACY_SHA = "c75b940212092f96fce05d0b4b4b130ead0780fa307005d10959e7d3f4f221bd"
RDFS_LABEL = "http://www.w3.org/2000/01/rdf-schema#label"

def sha256(data):
    return hashlib.sha256(data).hexdigest()

def fetch(url, accept, limit=MAX_DOWNLOAD):
    req = urllib.request.Request(url, headers={"Accept": accept, "User-Agent": "FRAME-OpenCatalog-Audit/1.0 (read-only metadata evaluation)"})
    with urllib.request.urlopen(req, timeout=90) as response:
        data = response.read(limit + 1)
        if len(data) > limit:
            raise ValueError("Source response exceeds limit")
        return data

def read_json(path):
    return json.loads(pathlib.Path(path).read_text(encoding="utf-8-sig"))

def write_json(path, obj):
    pathlib.Path(path).write_text(json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True) + "\n", encoding="utf-8")

def norm_title(value):
    # Preserve punctuation and diacritics to avoid sequel/remake collisions.
    # NFKC accepts fullwidth Japanese letters, then casefold and collapse spaces.
    return " ".join(unicodedata.normalize("NFKC", value).casefold().split()) if isinstance(value, str) else ""

def title_value(value):
    if not isinstance(value, str):
        return None
    value = " ".join(value.split())
    if not (1 <= len(value) <= 400) or any(ord(c) < 32 for c in value) or re.match(r"(?i)^(?:https?://|www\.)", value):
        return None
    return value

def year_value(value):
    match = re.match(r"^([0-9]{4})(?:$|[-/年])", str(value))
    if match and 1900 <= int(match[1]) <= 2100:
        return int(match[1])

def madb_id(value):
    if not isinstance(value, str):
        return None
    match = re.fullmatch(r"(?:(?:https?://mediaarts-db\.(?:artmuseums|bunka)\.go\.jp/id/))?(C[1-9][0-9]{0,14})", value)
    return match[1] if match else None

def ext_id(kind, value):
    if not isinstance(value, str):
        return None
    if kind == "madb":
        return ("madb:" + id_) if (id_ := madb_id(value)) else None
    if kind == "ap":
        return "ap:" + value if re.fullmatch(r"[a-z0-9][a-z0-9-]{0,100}", value) else None
    if kind in set(WD_PROPERTIES.values()) and re.fullmatch(r"[1-9][0-9]{0,14}", value):
        return kind + ":" + value
    return None

def literal_values(value):
    if isinstance(value, list):
        for item in value:
            yield from literal_values(item)
    elif isinstance(value, str):
        yield value
    elif isinstance(value, dict) and isinstance(value.get("@value"), str):
        yield value["@value"]

def nodes(value):
    # JSON-LD archives may contain a graph, a list of nodes, or standalone nodes.
    # Do not resolve remote context URLs or fetch any linked content.
    if isinstance(value, list):
        for item in value:
            yield from nodes(item)
    elif isinstance(value, dict):
        if "@id" in value:
            yield value
        for key in ("@graph", "@included"):
            if key in value:
                yield from nodes(value[key])

def evidence(source, ref, field, value, predicate, snapshot, digest):
    terms = WD_TERMS if source == "wikidata" else MADB_TERMS
    return {"source": source, "sourceRecord": ref, "field": field, "value": value,
            "predicate": predicate, "snapshot": snapshot, "sourceSHA256": digest,
            "terms": terms, "rightsStatus": "conditional-factual-field-review",
            "licenseNotice": "CC0 structured data" if source == "wikidata" else "MADB dataset reuse notice; applicable MADB Lab content CC BY 4.0 compatible",
            "modifications": "Selected factual fields; whitespace normalized; no artwork/descriptions"}

def wd_record(item, assertions, snapshot, digest):
    ref = WD_ID_LINK + item
    names, years, ids, ev, classified = set(), set(), set(), [], False
    for kind, value in sorted(assertions):
        if kind.startswith("title:"):
            if name := title_value(value):
                names.add(name)
                ev.append(evidence("wikidata", ref, "title", name, "P1476" if kind=="title:original" else RDFS_LABEL, snapshot, digest))
        elif kind.startswith("date:"):
            if year := year_value(value):
                years.add(year)
                ev.append(evidence("wikidata", ref, "year", year, kind.split(":",1)[1], snapshot, digest))
        elif kind == "classification" and value == "anime":
            classified = True
        elif kind.startswith("ref:") and (prop := kind.split(":",1)[1]) in WD_PROPERTIES and (id_ := ext_id(WD_PROPERTIES[prop], value)):
            ids.add(id_)
            ev.append(evidence("wikidata", ref, "identityReference", id_, prop, snapshot, digest))
    if not names:
        return None
    return {"id": "wikidata:"+item, "source": "wikidata", "sourceRecord": ref,
            "titles": sorted(names), "years": sorted(years), "refs": sorted(ids),
            "classification": "anime-class" if classified else "external-id-candidate", "evidence": ev}

def parse_wikidata(data, snapshot, digest):
    rows = collections.defaultdict(set)
    if not isinstance(data, dict) or not isinstance(data.get("results",{}).get("bindings"), list):
        raise ValueError("Unexpected or incomplete SPARQL JSON")
    for row in data["results"]["bindings"]:
        try:
            item = row["item"]["value"]
            kind = row["kind"]["value"]
            value = row["value"]["value"]
        except (KeyError, TypeError):
            raise ValueError("Malformed SPARQL row")
        match = re.fullmatch(r"https?://www.wikidata.org/entity/(Q[1-9][0-9]{0,14})", item)
        if not match or not isinstance(kind,str) or not isinstance(value,str):
            continue
        rows[match[1]].add((kind,value))
    return [record for item, assertions in sorted(rows.items()) if (record := wd_record(item,assertions,snapshot,digest))]

# Match only explicit title/name predicates. Never use arbitrary string fields,
# plot descriptions, credits, or image URLs as names.
MADB_TITLE_KEYS = {RDFS_LABEL, "rdfs:label", "label", "https://schema.org/name",
                   "http://schema.org/name", "schema:name", "name",
                   "https://schema.org/alternateName", "http://schema.org/alternateName",
                   "schema:alternateName", "alternateName",
                   "http://purl.org/dc/terms/title", "dcterms:title", "dc:title", "title"}
MADB_DATE_KEYS = {"https://schema.org/datePublished", "http://schema.org/datePublished",
                  "schema:datePublished", "datePublished", "https://schema.org/startDate",
                  "http://schema.org/startDate", "schema:startDate", "startDate",
                  "http://purl.org/dc/terms/issued", "dcterms:issued"}

MADB_CLASSES = {
    "207":"AnimationTVRegularSeries","208":"AnimationTVSpecialSeries",
    "209":"AnimationVideoPackageSeries","210":"AnimationMovieSeries",
}
MADB_GENRES = {
    "207":{"アニメテレビレギュラーシリーズ","アニメテレビレギュラーアニメシリーズ"},
    "208":{"アニメテレビ単発（スペシャル）シリーズ","アニメテレビ単発（スペシャル）アニメシリーズ"},
    "209":{"アニメビデオパッケージシリーズ"},
    "210":{"アニメ映画シリーズ"},
}
MADB_CLASS_NS = "https://mediaarts-db.artmuseums.go.jp/data/class#"
MADB_GENRE_KEYS = {"schema:genre","genre","https://schema.org/genre","http://schema.org/genre"}

def madb_category_matches(node, category):
    cls=MADB_CLASSES[category]
    types=set(literal_values(node.get("@type")))
    aliases={cls,"class:"+cls,MADB_CLASS_NS+cls,"https://mediaarts-db.bunka.go.jp/data/class#"+cls}
    genres={v for key in MADB_GENRE_KEYS for v in literal_values(node.get(key))}
    # Root collection file may also contain linked resources. C prefix alone
    # is insufficient; insist on collection type OR matching explicit genre,
    # and refuse explicit conflicting category evidence.
    known_type=bool(types&aliases)
    known_genre=bool(genres&MADB_GENRES[category])
    other_types={t for k,v in MADB_CLASSES.items() if k!=category for t in (v,"class:"+v,MADB_CLASS_NS+v,"https://mediaarts-db.bunka.go.jp/data/class#"+v)}
    other_genres=set().union(*(v for k,v in MADB_GENRES.items() if k!=category))
    return (known_type or known_genre) and not (types&other_types or genres&other_genres)

def parse_madb(zip_path,category):
    kind, digest = MADB_ASSETS[category]
    if sha256(pathlib.Path(zip_path).read_bytes()) != digest:
        raise ValueError("MADB source checksum mismatch")
    grouped = {}
    with zipfile.ZipFile(zip_path) as archive:
        infos = [i for i in archive.infolist() if not i.is_dir() and i.filename.lower().endswith((".json",".jsonld",".json-ld"))]
        if not infos or sum(i.file_size for i in infos)>MAX_ZIP_UNCOMPRESSED:
            raise ValueError("Unexpected MADB archive size or format")
        for info in infos:
            with archive.open(info) as f:
                doc = json.load(f)
            for node in nodes(doc):
                id_ = madb_id(node.get("@id"))
                if not id_ or not madb_category_matches(node,category):
                    continue  # exclude all non-matching collection types and individual items
                rec = grouped.setdefault(id_, {"id":"madb:"+id_,"source":"madb","sourceRecord":MADB_BASE+id_,
                                               "classification":kind,"titles":set(),"years":set(),"refs":[],"evidence":[]})
                for key,raw in node.items():
                    if key in MADB_TITLE_KEYS:
                        for value in literal_values(raw):
                            if name := title_value(value):
                                rec["titles"].add(name)
                                rec["evidence"].append(evidence("madb",rec["sourceRecord"],"title",name,key,MADB_RELEASE,digest))
                    elif key in MADB_DATE_KEYS:
                        for value in literal_values(raw):
                            if year := year_value(value):
                                rec["years"].add(year)
                                rec["evidence"].append(evidence("madb",rec["sourceRecord"],"year",year,key,MADB_RELEASE,digest))
    records=[]
    for rec in grouped.values():
        if rec["titles"]:
            rec["titles"]=sorted(rec["titles"]); rec["years"]=sorted(rec["years"])
            records.append(rec)
    if not records:
        raise ValueError("No valid MADB collection titles parsed; investigate schema, do not report zero coverage")
    return records

def legacy_refs(row):
    refs=set()
    for id_ in row.get("ids",[]):
        if isinstance(id_,str) and re.fullmatch(r"(?:ani|mal):[1-9][0-9]{0,14}",id_):
            refs.add(id_)
    for value in row.get("sources",[]):
        try:
            url = urllib.parse.urlparse(value)
            if url.scheme!="https" or url.username or url.password or url.port or url.fragment:
                continue
            hosts={"myanimelist.net":"mal","anilist.co":"ani","anidb.net":"anidb","kitsu.app":"kitsu","anisearch.com":"anisearch","livechart.me":"livechart","anime-planet.com":"ap"}
            kind=hosts.get(url.hostname)
            if kind and not url.query:
                match=re.fullmatch(r"/anime/([^/]+)/?",url.path)
                if match and (ref:=ext_id(kind,match[1])):
                    refs.add(ref)
            elif url.hostname=="animenewsnetwork.com" and url.path=="/encyclopedia/anime.php":
                query=urllib.parse.parse_qs(url.query)
                if set(query)=={"id"} and len(query["id"])==1 and (ref:=ext_id("ann",query["id"][0])):
                    refs.add(ref)
        except (ValueError,TypeError):
            continue
    return refs

def match_coverage(rows, records):
    refindex=collections.defaultdict(set)
    titleindex=collections.defaultdict(set)
    legacy_titles=[]; legacy_years=[]
    for i,row in enumerate(rows):
        titles={norm_title(v) for v in [row.get("title"),*row.get("aliases",[])] if norm_title(v)}
        legacy_titles.append(titles)
        legacy_years.append(row.get("year") if isinstance(row.get("year"),int) and row["year"]>0 else None)
        for title in titles:
            titleindex[title].add(i)
        for ref in legacy_refs(row):
            refindex[ref].add(i)
    by_id={} 
    duplicate_ids=set()
    for r in records:
        if r["id"] in by_id:
            duplicate_ids.add(r["id"])
        by_id[r["id"]]=r
    for id_ in duplicate_ids:
        del by_id[id_]
    # Explicit Wikidata->MADB collection ID plus a shared exact title. We
    # report only one-to-one links; this is not a title-level merge.
    crosslinks=collections.defaultdict(set)
    reverse=collections.defaultdict(set)
    for r in by_id.values():
        if r["source"]!="wikidata": continue
        for ref in r["refs"]:
            target=by_id.get(ref)
            if not target or target["source"]!="madb": continue
            if not ({norm_title(t) for t in r["titles"]}&{norm_title(t) for t in target["titles"]}): continue
            if r["years"] and target["years"] and not set(r["years"])&set(target["years"]): continue
            crosslinks[r["id"]].add(ref); reverse[ref].add(r["id"])
    confirmed_links={wd:next(iter(ids)) for wd,ids in crosslinks.items() if len(ids)==1 and len(reverse[next(iter(ids))])==1}
    matched=collections.defaultdict(set); methods=collections.Counter(); ambiguous=0; unmatched=0
    candidate_rows={}
    blocked=set()
    for r in by_id.values():
        titles={norm_title(t) for t in r["titles"]}
        refs={i for ref in r["refs"] for i in refindex.get(ref,())}
        title_hits={i for t in titles for i in titleindex.get(t,())}
        year_hits={i for i in title_hits if legacy_years[i] is not None and legacy_years[i] in r["years"]}
        # External IDs must all agree. A title match is required as a
        # corroboration so stale provider cross-links cannot bind silently.
        if refs:
            if len(refs)==1 and refs.issubset(title_hits):
                i=next(iter(refs))
                if r["years"] and legacy_years[i] and legacy_years[i] not in r["years"]:
                    ambiguous+=1; blocked.add(r["id"]); continue
                method="exact_reference_and_title"
            else:
                ambiguous+=1; blocked.add(r["id"]); continue
        elif len(year_hits)==1 and len(title_hits)==1 and r["classification"]!="external-id-candidate":
            i=next(iter(year_hits)); method="unique_exact_title_and_year"
        else:
            if title_hits: ambiguous+=1; blocked.add(r["id"])
            else: unmatched+=1
            continue
        candidate_rows[r["id"]]=i
        matched[i].add(r["id"]); methods[method]+=1
    # An explicit, corroborated one-to-one source link may bridge a missing
    # legacy reference; never propagate conflicting mappings.
    bridge_matches=0
    for wd, madb in confirmed_links.items():
        left,right=candidate_rows.get(wd),candidate_rows.get(madb)
        if left is not None and right is None and madb not in blocked:
            matched[left].add(madb); bridge_matches+=1
        elif right is not None and left is None and wd not in blocked:
            matched[right].add(wd); bridge_matches+=1
        elif left is not None and right is not None and left!=right:
            matched[left].discard(wd); matched[right].discard(madb); ambiguous+=2
    # Distinct records within a single source landing on the same legacy row
    # are not silently equated; keep unresolved. Cross-source overlap is
    # de-duplicated only as counts of existing matched rows, never as ID merges.
    unambiguous={}
    for i,ids in matched.items():
        counts=collections.Counter(by_id[id_]["source"] for id_ in ids)
        if not ids or any(n>1 for n in counts.values()):
            continue
        unambiguous[i]=ids
    source_hits=collections.defaultdict(set)
    for i,ids in unambiguous.items():
        for id_ in ids:
            source_hits[by_id[id_]["source"]].add(i)
    return {"legacyRecords":len(rows),"sourceRecords":len(records),"duplicateSourceIdentitiesExcluded":len(duplicate_ids),
            "confirmedCrossSourceLinks":len(confirmed_links),"crossSourceBridgeMatches":bridge_matches,
            "matchedDistinctLegacyRows":len(unambiguous),
            "matchedPercent":round(100*len(unambiguous)/len(rows),2) if rows else 0,
            "matchedBySource":{k:len(v) for k,v in source_hits.items()},
            "candidateMatchMethods":dict(methods),"ambiguousIndependentRecords":ambiguous,
            "unmatchedIndependentRecords":unmatched,"legacyRowsWithSameSourceCollisions":len(matched)-len(unambiguous),
            "commercialReleaseReady":False,
            "note":"Conservative coverage of matched existing rows, not a unique-title or licensing determination. No existing ID rewritten."}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--legacy",required=True);p.add_argument("--output",required=True)
    p.add_argument("--fetch",action="store_true",help="Fetch official allowlisted public metadata; no authentication")
    p.add_argument("--wikidata-json");p.add_argument("--madb-dir")
    a=p.parse_args()
    if a.fetch and (a.wikidata_json or a.madb_dir):
        p.error("Choose fetch or local evidence files")
    legacy=read_json(a.legacy)
    if legacy.get("sourceSHA256")!=LEGACY_SHA or legacy.get("snapshot")!="2026-49" or not isinstance(legacy.get("rows"),list):
        raise ValueError("Unexpected legacy snapshot")
    out=pathlib.Path(a.output);out.mkdir(parents=True,exist_ok=True)
    source_status={}; records=[]; today=datetime.datetime.now(datetime.timezone.utc).isoformat()
    if a.fetch or a.wikidata_json:
        try:
            raw=fetch(WD_ENDPOINT+"?"+urllib.parse.urlencode({"query":WD_QUERY}),"application/sparql-results+json") if a.fetch else pathlib.Path(a.wikidata_json).read_bytes()
            digest=sha256(raw);data=json.loads(raw); wd=parse_wikidata(data,today,digest)
            if len(wd)<1000 and a.fetch: raise ValueError("Incomplete Wikidata response")
            records.extend(wd)
            source_status["wikidata"]={"status":"ok","candidateRecords":len(wd),"classifiedAnime":sum(r["classification"]=="anime-class" for r in wd),"responseSHA256":digest,"retrieved":today,"endpoint":WD_ENDPOINT}
        except Exception as ex:
            source_status["wikidata"]={"status":"failed","errorType":type(ex).__name__,"reason":str(ex)[:160]}
    if a.fetch or a.madb_dir:
        for cat,(kind,digest) in MADB_ASSETS.items():
            try:
                filename="metadata"+cat+"_json.zip"
                if a.fetch:
                    url="https://github.com/mediaarts-db/dataset/releases/download/"+MADB_RELEASE+"/"+filename
                    z=out/filename;z.write_bytes(fetch(url,"application/zip",12*1024*1024))
                else: z=pathlib.Path(a.madb_dir)/filename
                result=parse_madb(z,cat)
                records.extend(result)
                source_status["madb-"+cat]={"status":"ok","candidateRecords":len(result),"category":kind,"sha256":digest}
            except Exception as ex:
                source_status["madb-"+cat]={"status":"failed","errorType":type(ex).__name__,"reason":str(ex)[:160]}
    if not source_status: p.error("No sources selected")
    report=match_coverage(legacy["rows"],records)
    report["sources"]=source_status
    report["sourceRecordCounts"]=dict(collections.Counter(r["source"] for r in records))
    report["complete"]=all(s["status"]=="ok" for s in source_status.values())
    # Only private/local audit files contain source-specific titles/evidence.
    # Never publish or commit these outputs; CI logs only counts and hash status.
    write_json(out/"candidate-evidence-private.json",records)
    write_json(out/"coverage-summary.json",report)
    print(json.dumps(report,ensure_ascii=False,indent=2,sort_keys=True))
    if not report["complete"]: raise SystemExit(2)

if __name__=="__main__":
    main()
