# FRAME catalog source evidence (development only)

The existing catalog is pinned to snapshot 2026-49. Its ODbL/DbCL notices and link relationships do not establish the provenance or redistribution terms of each merged field. The ledger records the snapshot, a deterministic hash of each generated row, its reference URLs, field groups, and individual provider policy statuses. All legacy merged records remain pending until each field can be independently sourced or supported by a documented grant. Pending is an evidence status, not a finding that a record infringes copyright.

## Run locally

```sh
node tools/frame-rights-ledger.cjs path/to/generated/independent-data/catalog.json path/to/private-audit-output
node --test tests/frame-rights-ledger.test.cjs
```

Do not commit the generated catalog, ledger JSONL, commercial correspondence, or private evidence. This tool is not wired into the existing beta and does not change users' anime identifiers, data, artwork, API behavior, storage, or deployment. The standalone commercial export assertion intentionally refuses publication; a commercial export and field-specific allowlist would require separate review and implementation.

## Candidate independent sources (review before importing)

- Wikidata structured data: https://www.wikidata.org/wiki/Wikidata:Copyright (CC0; external content not covered).
- Media Arts Database: https://github.com/mediaarts-db/dataset (published metadata reuse guidance, preserve attribution and disclose changes; separate third-party rights). Series collections and individual episode/package/film items must not be counted as equivalent unique titles.
- TVmaze API: https://www.tvmaze.com/api (check attribution, share-alike and source-specific restrictions).
- Existing aggregate: https://github.com/cedya77/anime-offline-database/blob/2026-49/README.md (read the rights caveat and pinned license notice).

Next: ingest permitted fields from direct sources into a separate, deduplicated import fixture, retain stable identifiers, validate cross-source matches, track the direct source/record/license for every imported field, and measure total distinct series coverage before considering a replacement. Do not use third-party artwork or imply a commercial permission has been granted. This is a source-evidence workflow, not legal advice or a guarantee of clearance.
