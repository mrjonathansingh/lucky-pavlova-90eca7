"""Source-only second-pass REVIEW. Do not publish or migrate candidate IDs."""
import collections
import unicodedata

def guarded_key(value):
    # Unicode compatibility and case, Latin accents, punctuation and space
    # variation. Keep letters, all digits, and non-punctuation symbols
    # (e.g. '+' and '×') so numbered seasons aren't stripped.
    if not isinstance(value,str):return ""
    chars=[]
    for ch in unicodedata.normalize("NFKD",value).casefold():
        category=unicodedata.category(ch)
        if category.startswith("M"):
            # Keep non-Latin diacritics, including Japanese voiced kana.
            if not chars or "LATIN" not in unicodedata.name(chars[-1],""):
                chars.append(ch)
        elif ch.isspace() or (category.startswith("P") and ch not in "#&"):
            continue
        else:chars.append(ch)
    key=unicodedata.normalize("NFC","".join(chars))
    # Avoid tiny abbreviations; four East Asian characters are informative.
    n=sum(c.isalnum() for c in key)
    east=sum("CJK" in unicodedata.name(c,"") or "HIRAGANA" in unicodedata.name(c,"") or "KATAKANA" in unicodedata.name(c,"") for c in key)
    return key if n>=6 or east>=4 else ""

def review_candidates(C,legacy,records,strict):
    sources=collections.Counter(r["id"] for r in records)
    exact=collections.defaultdict(set); normalized=collections.defaultdict(set)
    row_keys=[]; row_exact=[]; row_refs=[]
    for i,row in enumerate(legacy):
        names=[row.get("title"),*row.get("aliases",[])]
        x={C.norm_title(n) for n in names if guarded_key(n)}
        k={guarded_key(n) for n in names}-{""}
        row_keys.append(k);row_exact.append(x);row_refs.append(C.legacy_refs(row))
        for n in x:exact[n].add(i)
        for n in k:normalized[n].add(i)
    occupied=set(strict["matched_rows"])
    archive_assigned={i for id_,i in strict["candidate_rows"].items() if id_.startswith("bangumi-archive:")}
    candidates=collections.defaultdict(list); reasons=collections.Counter(); match_methods=collections.Counter()
    for r in records:
        if r["source"]!="bangumi-archive":continue
        id_=r["id"]
        if sources[id_]!=1 or id_ in strict["duplicate_ids"]:
            reasons["duplicate-source-id"]+=1;continue
        if id_ in strict["candidate_rows"]:
            reasons["already-strict-or-collision"]+=1;continue
        if r.get("refs"):
            # Never relax a contradictory external identifier.
            reasons["external-reference-requires-strict-review"]+=1;continue
        fmt=r.get("classification","").removeprefix("bangumi-archive:")
        years=r.get("years",[])
        if fmt not in {"TV","OVA","ONA","MOVIE","SPECIAL"} or len(years)!=1:
            reasons["insufficient-year-format"]+=1;continue
        year=years[0]
        names=r["titles"]; x={C.norm_title(n) for n in names if guarded_key(n)}
        keys={guarded_key(n) for n in names}-{""}
        hits={i for key in keys for i in normalized[key]}
        if not hits:
            reasons["no-informative-title-overlap"]+=1;continue
        # Unknown year/type on a title-sharing alternate row is unresolved
        # competition; don't confidently choose a remake/season.
        if any(not legacy[i].get("year") or legacy[i].get("type") in (None,"","UNKNOWN") for i in hits):
            reasons["competing-missing-year-or-format"]+=1;continue
        near={i for i in hits if legacy[i].get("type")==fmt and abs(legacy[i]["year"]-year)<=1}
        same={i for i in near if legacy[i]["year"]==year}
        if len(same)==1 and len(near)==1:
            i=next(iter(same))
            method="exact_title_unique_year_format" if row_exact[i]&x else "normalization_unique_year_format"
        elif not same and len(near)==1:
            i=next(iter(near))
            # Independent alias evidence: at least two different folded
            # keys also match exact titles, not two punctuation variants.
            shared={guarded_key(n) for n in row_exact[i]&x}-{""}
            if len(shared)<2:
                reasons["adjacent-year-needs-two-aliases"]+=1;continue
            method="adjacent_year_two_exact_aliases"
        else:
            reasons["multiple-or-no-compatible-year-format"]+=1;continue
        if i in archive_assigned:
            reasons["conflicts-with-strict-archive-assignment"]+=1;continue
        if C.conflicting_refs(r["refs"],row_refs[i]):
            reasons["external-reference-conflict"]+=1;continue
        candidates[i].append((id_,method))
    additional=set(); corroborating=0; collided=0
    for i,found in candidates.items():
        if len(found)!=1:
            collided+=1;continue
        # A strict union match can gain extra corroboration but isn't a
        # coverage increase. Same-source collisions are not counted.
        _,method=found[0]
        match_methods[method]+=1
        if i in occupied:corroborating+=1
        else:additional.add(i)
    baseline=len(occupied); expanded=baseline+len(additional)
    return {"strictMatchedLegacyRows":baseline,"additionalReviewOnlyRows":len(additional),
            "strictPlusReviewCandidateRows":expanded,
            "strictPlusReviewPercent":round(100*expanded/len(legacy),2) if legacy else 0,
            "reviewMethods":dict(match_methods),"reviewReasons":dict(reasons),
            "reviewCandidateCollisionsExcluded":collided,
            "extraCorroboratingAlreadyMatchedRows":corroborating,
            "commerciallyApprovedRows":0,"commercialReleaseReady":False,
            "note":"Review-only associations; no identities merged or approval inferred."}

def inventory(archive):
    """Distinct source subjects, no claim of distinct anime or clearance."""
    counts=collections.Counter(r["id"] for r in archive)
    duplicate_ids={id_ for id_,n in counts.items() if n>1}
    canonical=[r for r in archive if r["id"] not in duplicate_ids]
    formats={"bangumi-archive:"+k for k in ("TV","MOVIE","OVA","ONA","SPECIAL")}
    ready=[r for r in canonical if len(r["years"])==1 and r["classification"] in formats]
    by_key=collections.defaultdict(set)
    for r in ready:
        for title in r["titles"]:
            if key:=guarded_key(title):
                by_key[(key,r["years"][0],r["classification"])].add(r["id"])
    potential_dups=set()
    for ids in by_key.values():
        if len(ids)>1:potential_dups.update(ids)
    return {"distinctSourceSubjects":len(counts),"duplicateSourceIdsExcluded":len(duplicate_ids),
            "withYearAndFormat":len(ready),
            "withYearAndFormatNoSharedTitleFlag":len(ready)-len(potential_dups),
            "withYearAndFormatSharedTitleReviewFlag":len(potential_dups),
            "missingYearOrFormat":len(canonical)-len(ready),
            "note":"Source subject IDs, not a proven unique-work catalog. Shared title flags are not duplicate determinations."}
