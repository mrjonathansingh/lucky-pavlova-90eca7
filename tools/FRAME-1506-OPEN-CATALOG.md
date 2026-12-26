# FRAME open catalog: source-separated coverage experiment

This development-only importer does not alter FRAME 150.4, saved identifiers,
theme assets, the web app or Android package. It generates a private
development evidence file and counts possible links to the existing pinned
comparison snapshot. All rights decisions remain conditional; no export is
commercially approved.

## Direct sources

- [MADB dataset release 1.2.23](https://github.com/mediaarts-db/dataset/releases/tag/1.2.23):
  only checksum-pinned TV regular/special, video package **collections**, and
  movie **collections** (207–210). Excludes individual episodes, package items,
  and records without collection IDs, titles, or explicit matching collection class/genre. A video or movie collection
  is not necessarily a unique title.
  [Dataset reuse notice](https://github.com/mediaarts-db/dataset) and
  [MADB Lab terms](https://mediag.bunka.go.jp/madb_lab/user_terms/) provide
  reuse terms, including commercial use of covered content, attribution,
  disclosure of modifications and third-party-rights exclusions.
  Attribution: Media Arts Database (MADB), National Center for Art Research,
  National Museum of Art, Japan; source metadata selected and normalized by FRAME.
- [Wikidata structured data CC0](https://www.wikidata.org/wiki/Wikidata:Copyright):
  The official Wikidata Query Service endpoint is used; the initial QLever mirror request was rate-limited, so its results were not included. No repeated requests to the rate-limited mirror.
  Selected title labels, original title, date/year and external identifiers.
  Entities merely carrying an external identifier are candidate records,
  not confirmed anime classes. Source assertions are not a grant over linked
  websites. Query results are hashed and retrieval time is recorded; the
  mirror is live, so counts may change.

- [bangumi-data v0.3.132](https://github.com/bangumi-data/bangumi-data/tree/719e1f51a25cfea3f440e170eeac5389ada4c5b3): separate community dataset (not the Bangumi website/API). Its pinned README explicitly licenses its data under CC BY 4.0. The exact dist/data.json at commit 719e1f51a25cfea3f440e170eeac5389ada4c5b3 is verified by its Git blob ID 6f25e7d5daf6e5944c4ec81a29faa90d1afb8a68 and byte length; SHA-256 is calculated upon retrieval and recorded in the evidence. Only original titles, English/Japanese title variants, start year (GMT+8 grouping), format, and numeric MAL, AniList and AniDB cross-reference IDs are used. Each imported field retains source version, record index, row hash, predicate, license and attribution. The source references do not confer permission to retrieve linked sites' data. No site URLs, resource links, descriptions, translations outside English/Japanese, artwork or other third-party content are imported. Attribution: bangumi-data contributors; selected fields normalized by FRAME; https://creativecommons.org/licenses/by/4.0/.

No descriptions, ratings, images, streaming links, episodes, or data retrieved
from other providers are imported. Each selected factual field has source
record, predicate, source version/response hash, terms and evidence status.
The original aggregate is used locally for matching only; no facts are copied
into the candidate evidence from it.

## Matching

Exact normalized title/alias plus consistent unique reference, or a unique
exact title plus matching year (only a classified anime or MADB collection).
Known inconsistent years and conflicting source IDs are rejected. Cross-source
links require an explicit Wikidata MADB collection assertion, shared exact
title, non-conflicting known years, and one-to-one links. Same-source collisions
are excluded for that particular source; an independent unambiguous source
can still contribute evidence for the same legacy row. The strict
all-source collision-free count is separately reported for comparison to
150.6. Bangumi-data matches also require compatible release formats; reject
conflicting known IDs even where the incorrect reference is not in the legacy
index. Report per-source coverage, overlap, exclusive additions and release-era
coverage. All match counts are conditional associations only.  No fuzzy matching, automatic identifier migration, or claims of
total unique anime count. Unmatched records may still be useful but are not
counted as verified coverage. Commercial clearance is still a separate review.

## Run

```sh
python3 tests/frame-open-catalog-test.py
python3 tools/frame-open-catalog.py --fetch --sources madb bangumi-data --legacy path/to/pinned/catalog.json --output path/to/private/output
```

The CI audit executes only on the isolated rights branch, verifies the same
legacy snapshot checksum, and prints aggregate counts and source statuses.
No files containing imported data or the legacy catalog are uploaded.
Wikidata is expressly deferred in this run after the previous mirror rate limit
and official endpoint server error; no repeated query is sent. When it can be
evaluated, select `wikidata` explicitly or provide an authorized local response.
The report distinguishes selected-source completeness from all-source completeness.
If an attempted source fails or the schema is not recognized, the audit reports
that failure; successful sources remain useful. No actual commercial approval
is inferred from any match. The candidate evidence is not an app build.
