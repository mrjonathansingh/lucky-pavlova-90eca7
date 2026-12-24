FRAME 145 hybrid integration preview. Native typed search uses the SHA-256 verified December 6 snapshot, 25 results per page up to 100 candidates. Exact unique MAL/AniList identity required; no legacy search fallback. Explicit-tag exclusion is best effort, not a complete age rating. Optional preview cover references default off, exact source keys and allowlisted hosts, no artwork bytes bundled. Refresh search after toggling. Existing browse/trending, franchise details, saves, episode enrichment, schedule and native notifications still use original providers. This is not a commercial-ready replacement; existing user storage schema unchanged. New deployment has its own browser storage origin. Do not publish to production. Data attribution and modified catalog downloadable in footer. No automatic source updates or rights clearance.

FRAME 145.1: Schedule has an opt-in TVmaze calendar. The original schedule remains the default, including its My anime only filter. The independent view requests Japanese broadcast and web listings, filters Japanese animation and obvious explicit genres where labeled, and shows TVmaze season/episode numbers, local scheduled times, and countdowns. Entries without a verified time use the provider date and no countdown. Data is deduplicated by TVmaze episode ID, bounded to the displayed week, paced to reduce rate-limit errors, cached in memory for 15 minutes on complete responses, and labeled partial when any source fails. No automatic season/watchlist matches, alert changes, data writes, artwork, or poster loading. TVmaze API data is credited and linked under CC BY-SA; complete coverage and local streaming availability are not guaranteed. Preview only; no production release.

FRAME 145.2: confirmed TVmaze season links in the independent calendar. Select an existing saved TV/ONA title with an exact unique catalog ID, search TVmaze, review the show and range, and confirm. Automatic suggestions require unique exact title/alias, season start year and full contiguous episode count. Split cours can be linked manually to listed contiguous ranges. No automatic writes to saved progress; links are separate browser-local preview data. My anime only shows confirmed linked items and mapped FRAME episode numbers. Settings > Notifications offers optional TVmaze in-app alerts for mapped episodes not watched, whose scheduled time passed after opt-in and confirmation (within 48 hours). Original AniList alerts must be disabled first; native Android/background behavior remains legacy only. No streaming release guarantees, no automatic mappings for incomplete/ambiguous records; future episodes beyond a confirmed range require review. Link and alert preview storage are separate from existing watchlist/export.

FRAME 145.3 Android API phase 4: opt-in TVmaze background alerts use the exact confirmed season ranges and saved progress. The Android bridge reconfigures on link, watchlist, progress, opt-in and visibility changes; no full library or credentials are transmitted. A persisted network-constrained JobScheduler job requests hourly execution with up to 20 confirmed shows per batch, fixed API origin, bounded responses, 429 backoff to a later job, exact timestamps and a separate bounded native notification ledger. The original AniList alert mode remains the default; selecting it cancels the TVmaze job, and TVmaze cannot enable while legacy native alerts are enabled. Browser previews keep in-app-only checks. Android phone notifications and the in-app inbox are separate channels, each with its own dedup ledger; the in-app inbox still needs a foreground check. Times are scheduled airing times, not streaming availability. System scheduling may be delayed or stopped by notification settings, battery optimization or force-stop. Only the isolated CI debug APK with application ID app.frame.anime.api4beta is authorized for testing (side-by-side, separate data); do not install as an update to production or uninstall production to test. Import a backup copy for testing. No production signing or publication. Actual delivery, reboot, background permission and update continuity require physical device testing.

FRAME 146 combines notification diagnostics and independent anime browsing/details. The independent mode is the beta default; uncheck Independent catalog for browse and details (reloads) to restore legacy feeds and detail behavior. The pinned catalog now retains aggregate score, studio, runtime and exact source-related IDs. Home season picks and Discover airing titles are snapshot-based, not live trending; Top rated uses valid snapshot scores, Upcoming uses listed release status/year, not streaming availability. Independent details include related titles (untyped relationships, not inferred season order), tag-similarity recommendations, and mapped TVmaze episode names/dates when a saved season has a confirmed link. The save button stores only the selected exact anime, not unverified franchise seasons. Original details and franchise save remain available explicitly, as do original library episode-enrichment paths; missing synopses, live popularity and streaming availability are not fabricated. Preview covers are still opt-in. No change to original watchlist schema or locked artwork.
Notifications: Settings > Notifications includes a real device test notification, not a fabricated episode. Android tests use the existing TVmaze notification channel and explicit permission prompt; the CI APK uses app.frame.anime.api146beta with separate data from 138 and 145.3. On supported browsers including installed iOS Home Screen apps, explicit user action requests permission; actual new TVmaze episode alerts may use the service worker's local notification function while the page is running, opt-in separately. In-app inbox remains available. Closed-app iOS Web Push requires a server-side subscription store, VAPID credentials and scheduled delivery; not provisioned or claimed. Android actual background delivery and iPhone notification display require physical device verification. The web preview is a separate origin; import a backup copy. No production release.

## FRAME 147.0–147.2 isolated cloud sync beta

New separate Free-tier Supabase project (FRAME 147 Beta, US East), with SQL migration
`cloud/frame147-sync.sql`. Public client URL and publishable key only; no service-role
key or password in the app. Managed SDK version and its dependency lockfile are
pinned in `cloud/client`. Existing production app, library keys, signing and locked
worlds unchanged. Side-by-side Android debug package: `app.frame.anime.api147beta`.

Settings → Account & cloud sync: managed email/password auth, explicit opt-in for
this device, first upload confirmation, sync on reconnect/while visible, optimistic
revision checks and three-way merge. Conflict choices affect only conflicting fields,
and unchanged records are preserved. Five last cloud revisions can be exported through
the existing backup format; imports retain existing merge-forward behavior. This is
app-level version history, not a provider-wide disaster-recovery backup. Local watch
activity, legacy data, keys, profile, worlds, confirmations/notification settings and
provider preferences stay local; private notes are included with other synced Hunter
data only after opt-in. An older or malformed snapshot fails closed. Device-local
journal rolls incomplete writes back before original controllers load. Sync requires
Web Locks support and is paused on an account switch. A new account should use a
different browser profile/device, not overwrite someone else's local list. Local
data remains after sign-out; don't use a shared browser profile for private notes.

The Free plan limits database and bandwidth independently of active-account quota.
The default Supabase verification email service is limited to project team addresses
and has a small rate limit; public launch requires an approved free-tier SMTP provider
or a social identity provider, configured redirect URLs, password recovery, abuse
controls and real device authentication tests. The app does not turn off email
verification or expose administrator credentials to bypass these limits.

The Settings rehearsal uses fictional in-memory tracker records and performs no network,
does not inspect the user's list, and cannot prove live authentication. Database tests
on the isolated project were run with synthetic identities in a rolled-back transaction:
first revision, compare-and-swap, five-revision retention, direct write denial,
anonymous execute denial, and both read/write ownership separation. Security advisor
returned no lints; test rows were confirmed absent. Physical-device and real email
confirmation/login tests remain outstanding.

## FRAME 147.3 — cloud storage optimization

The beta keeps the original full current snapshot for instant, lossless recovery
(including catalog text/covers, user-saved notes, titles and unknown fields). Earlier
revisions are now owner-only reverse changes, indexed by exact anime ID and field.
The active state plus the four earlier revisions stays recoverable; large or
non-normalizable changes fall back to a full previous snapshot, never silently
drop data. For an upgraded account with legacy history, the same history RPC reads
legacy full backups until ordinary five-revision retention expires them. Every
generated reverse change must reconstruct the exact prior JSON before committing.
SQL lives in `cloud/frame1473-storage.sql`. No new vendor, paid feature, or storage
service. The old FRAME 147 RPCs remain backwards compatible.

New clients use a tiny revision check when the last acknowledged base is available
and download a full snapshot only when the cloud revision changes. Conditional
commits still reject stale versions and explicit conflict choices remain required.
The initial save and subsequent actual edits still send full validated snapshots;
only polling and historical storage are compacted. Storage savings vary with data
size, changes, compression, table overhead and free-tier database limits. Retained
copies are app-level backups, not disaster recovery. Public email setup and physical
device login verification remain outstanding.

Live beta database verification (rollback-only, three fictional accounts, no rows
left behind): 100 synthetic anime entries, six episode updates, last five revisions
retained. Old head + five full backups: 284,652 serialized JSON bytes. Optimized
head + four reverse changes: 47,694 serialized JSON bytes (~83.2% reduction for
this sample, not a prediction of actual physical database usage). Exact complex
recovery, legacy backup fallback, duplicate identity rejection, stale writes,
cross-account isolation, anonymous claim rejection and direct-write denial passed.
Supabase security advisor returned an Auth warning for disabled leaked-password
protection, not a storage policy finding. Public account-hardening remains a
launch task; no paid services activated.

### FRAME 148 — launch readiness beta
Adds verified-account checks, stronger new-password validation, transient
reauthentication for password changes, privacy information, and cancelable
owner-only deletion requests. The beta database pauses cloud snapshot writes
while deletion is pending; backups remain readable. No account is automatically
deleted. Rollback-only database fixtures passed owner isolation, idempotence,
write pause, cancellation, backup retention and rejection of unverified or
anonymous identities; all fixture records were rolled back. Security advisor
still flags disabled leaked-password protection. See tools/FRAME-148-LAUNCH.md
for remaining email, recovery, actual deletion processing, device and store gates.

### FRAME 148.1 — initial welcome screen
A full-screen welcome appears before the tracker for first-time visitors and
after explicit sign-out. The same managed sign-in form is moved between the
welcome screen and Settings; no additional auth client or credentials are
created. A verified returning account enters automatically. Guest choice is
remembered by device and pauses cloud sync; Settings remains available for
sign-in. If authentication is unavailable, local guest entry still works.
Public signup/email/recovery, actual deletion processing, real-device login
and store review remain unverified. No database changes in this milestone.

### FRAME 148.2 — poster and signup feedback bugfix
The independent-catalog cover toggle was off by default, causing blank cards
everywhere after switching to the independent feed. Private beta now shows the
exact existing approved-host catalog image references by default, with a
persistent "Show anime posters" opt-out. Both full and thumbnail references
come from the same pinned record, with same-record error fallback. Unavailable
posters are labeled instead of replaced by unrelated artwork. Saved blank
posters are recovered for display from a unique exact catalog identity without
writing library or cloud state. No artwork is rehosted or added to the catalog.
Provider availability, rights and public release permission remain unverified.

The same sign-in form now provides actionable managed-auth error feedback and
a resend-confirmation action with a 60-second local cooldown. Provider limits
still apply; the UI never promises delivery, bypasses verification, or changes
Auth settings. Supabase's built-in mail is limited to project-team addresses
and two sends per hour at the time of the repair. Public/custom SMTP and the
stable redirect URL still need configuration and end-to-end testing. One
verified account was present, with no recorded successful sign-in; no identity
or credentials inspected. No new paid service.
