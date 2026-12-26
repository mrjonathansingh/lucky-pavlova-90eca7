# FRAME 150.4 — isolated catalog coverage beta

User approved independent FRAME identities and catalog coverage work after the
150.3 audit (26 December 2026). The complete 2026-49 pinned snapshot is retained.
No new source is fetched, scraped, uploaded, or separately licensed by this
change. Data license and upstream provenance review is still a commercial-launch
gate; a stable source reference is not evidence of permission.

## Behavior
- Legacy MyAnimeList / AniList identifiers are preferred exactly as before.
- New source-backed IDs use the reserved `frame-v1-<source>-<id>` namespace.
  Only recognized exact HTTPS source links are accepted; ambiguous source
  identifiers are refused. All unique source aliases resolve to the same row.
  No titles, invented numeric IDs, or inferred franchise matches are used.
- Source aliases also resolve to existing records when appropriate. Future
  catalog refreshes must preserve old aliases via an explicit reconciliation
  and migration ledger before replacing the pinned snapshot. Source URLs can
  change or disappear; no automatic title-based migration is permitted.
- Content exclusion stays unchanged. Filtered results do not crowd out eligible
  results. Canonical title, exact punctuation and released titles win relevant
  search ties before partial matches. No new remote images.
- New IDs can be saved, backed up, restored, synced, and linked to a manually
  confirmed TVmaze range. Saved progress uses known catalog episode counts;
  generic numbered episodes are not fabricated episode titles. New IDs are
  never passed into the legacy provider episode/season lookup. Rich details for
  new IDs depend on independently available data.
- Historical source artwork and build recipe are preserved; a final overlay
  transforms only generated beta output. Production package/default version
  and signing settings stay unchanged.

## Local fixture check
Previous APK-derived 2026-49 catalog: 38,684 records, 30,744 eligible. Candidate
recovers 6,001 additional records, 36,745 eligible, 1,938 content-filtered and
one unresolved record. All former eligible IDs remain unchanged. This is
not an exhaustive coverage or rights guarantee. Run the CI full scope gate,
tests, original-art validation and isolated debug compilation before testing
the preview. No release or billable service is activated.
