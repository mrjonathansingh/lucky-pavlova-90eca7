# Data safety worksheet — not a submitted declaration
Based on source inspection, not a verified network capture. Reconcile with the final Play Edition and Google Play's definitions of collection, sharing and ephemeral processing.

| Data or feature | Observed implementation | Final review needed |
|---|---|---|
| Profile name | Local storage | Backup behavior; ensure no external transmission |
| Watchlist, progress, ratings, notes and shelves | Local storage; alert watch IDs/progress in native preferences | Confirm requests never upload personal list; backup policy |
| Search terms / app interactions | Catalog requests to AniList/Jikan | Provider processing and retention; classify app activity |
| Public title IDs and episode queries | Catalog, schedule, details and enrichment requests | Provider permissions and request content |
| IP/device metadata | Network connections to API/image hosts | Determine actual collection/sharing and retention |
| Optional API key | TMDB key in local storage and TMDB requests if configured | Credential handling and provider policy |
| Backup files | User-selected import and export | Confirm document picker scope and data retention |
| Notifications | Android notification permission and native background checks | User choice, scheduling and policy disclosures |
| Advertising/analytics/accounts | No account service or ad SDK established in inspected files | Full dependency and runtime audit before declaring absence |

Verify TLS, any WebView requests, cached artwork, server/provider logs, app backup rules, target audience and deletion controls. Do not select "No data collected" simply because saved progress is local. Final answers require a verified build and owner approval.
