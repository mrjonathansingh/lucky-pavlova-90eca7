# FRAME 155 — store disclosure worksheets (DRAFT, NOT SUBMITTED)

Reviewed 27 December 2026 against FRAME 154 protected beta commit bf20a6df8c0130534f8c9371e103c938ee35f531. This is an operator worksheet, not a Play Console upload CSV, Apple privacy label, legal certification, release build or actual store submission. The owner approved worldwide availability subject to law and age 13+; legal publisher name/effective date remain pending. The owner raised monetization; present build has no billing. Do not submit a "No purchases" answer for a later monetized build without re-auditing it.

## Platform boundaries

- Android: isolated debug package app.frame.anime.api150beta, version 15400, target/compile SDK 35, WebView delivering app-controlled code. No native payment dependency, ad SDK, analytics SDK, device-ID collection permission, camera, microphone, contacts, health or location permission in reviewed source. Source manifest permissions: INTERNET, ACCESS_NETWORK_STATE, RECEIVE_BOOT_COMPLETED, POST_NOTIFICATIONS. Service binding permission is not a user-facing data permission. Existing default production package/signing unchanged. Compile and signature verification passed at 154, actual installed release and merged manifest must still be audited.
- Android manifest has android:allowBackup="true" and no reviewed exclusions for the WebView data/account storage. OS backup/restore may copy device data when enabled. Confirm real OS backup scope, exclude authentication secrets with tested fine-grained rules if needed, and decide whether any device library backup should remain supported before release. Do not disable backups or clear saved data as part of this disclosure task.
- Web/PWA: protected Vercel origin; optional 153 background Web Push test only on that exact origin, not the Android native wrapper. Local and native scheduled reminders use title/source identifiers with online schedule services. Vercel Web Analytics not enabled as checked in 154; hosting/beta authentication can still create operational records. PWA on iPhone is not an App Store binary.
- Apple: no iOS native project/Info.plist/PrivacyInfo.xcprivacy in reviewed repo tree. Worksheet is a **conditional future native-app baseline** based on common web code and expected sign-in/sync, not a label for an existing iOS app. Re-audit actual signed build, dependencies, all native permissions, WebView, privacy manifest/required-reason APIs, ATT and any StoreKit product before submitting.

Google Play counts off-device transmission including controlled WebViews and third-party SDKs; optional collection or ephemeral transmission can still be declarable. "Sharing" is a separate determination, with qualifying processor/user-initiated exceptions; do not automatically exempt independent catalog providers. Apple considers its different collection/retention and identity linkage definitions; optional sync is a main feature, not an automatic disclosure exception.

## Google Play — general questionnaire working answers

| Field | Recommended draft answer | Release condition |
|---|---|---|
| Collects or shares user data? | Yes | Account information, sync and online request data. Never choose "no data collected" because guest tracking works offline. |
| Data encrypted in transit? | Yes — candidate design uses HTTPS; not final | Android cleartext prohibited; verify all real request/redirect paths and actual release artifact, SDK/vendor traffic. At-rest security is separate; no claim of end-to-end encrypted sync. |
| Account creation method | Google OAuth / existing email-password sign-in; exact creation methods **verify** | Email sign-up disabled in this beta; confirm first Google sign-in enrollment and which methods are enabled on the released version; existing password access does not prove password creation. |
| Can users request deletion? | Yes, in-app verified account deletion request and outside-app support assistance in draft | Actual authorized processor exists, no production user trial; publish stable external request URL, set verified handling and processing timetable, rehearse with a disposable account. Pending/frozen is not deleted; receipt confirms processing only. |
| Can users delete specific data without deleting account? | Local removal/export available; cloud item edits sync if enabled; separate privacy request channel draft | Do not claim store badge for server-side selective erasure until request process, historical revisions, backups/log retention and scope are verified. |
| Ads? | No ads configured in current beta | Not a promise for future build; re-audit SDKs. |
| Independent security review / certification? | No claim | Internal tests and RLS are not third-party certification. |
| Target audience | 13+ intended, conditional on actual age and territory controls | Play age groups/content rating separate; validate Families applicability, audience selection and actual app content. Do not submit guessed questionnaire answers. |
| Billing / purchases | No purchase system in reviewed 154 build; monetization decision pending | Re-audit purchase identifiers, status, price, refund/support flows and payment partner contracts before paid release. |

### Google Play — data type worksheet

Legend: YES = source evidence supports collecting data in the scoped build. REVIEW = release answer depends on real traffic, retention, sharing role and/or feature activation. NO PATH = no current path found, not an attestation. "Optional" means guest/feature opt-in must remain available to every user/region for that specific type. Collection row does not imply advertising/tracking.

| Google Play category / data type | Collect | Required? | Purposes to review/select | Sharing / ephemeral handling and evidence |
|---|---|---|---|---|
| Personal info / Email address | YES | Optional | Account management, App functionality | Supabase Auth, verified account, Google sign-in; stored, not ephemeral. Processor/exemption classification verify. |
| Personal info / Name | YES when Google basic profile is returned; verify actual scopes/fields | Optional | Account management, App functionality | Supabase user profile metadata, not publicly exposed; check OAuth consent and response field list without copying actual account data. |
| Personal info / User IDs | YES | Optional | Account management, App functionality, Fraud prevention/security/compliance | Auth UUID/provider identity, cloud revision owner, deletion/push control. Account IDs not advertising or device IDs. Processor terms verify. |
| Personal info / Other info | REVIEW | Optional where provided | Account management, Fraud prevention/security/compliance | Auth/session/metadata fields and technical identity context; verify actual managed auth storage and precise category. Do not disclose credentials in worksheet. |
| App activity / Other user-generated content | YES | Optional | App functionality | User-entered notes, collections and library records sent in opted-in cloud snapshot; stored, not ephemeral. Supabase processor status verify. |
| App activity / Other actions | YES | Optional for synced tracking; REVIEW online schedule flow | App functionality, potentially Personalization | Watch status, progress, likes/favorites, ratings, rewatches, provider title/ID lookups; intentional user activity, not usage telemetry by itself. Third-party schedule requests may occur while guest or local reminder enabled. |
| App activity / In-app search history | REVIEW — disclose online search/query transfer where present | Verify all release paths | App functionality | Local catalog search alone is not collection; legacy/provider queries may be transmitted. Verify actual typed search/detail/fallback flow, logging, independence, sharing and ephemeral status; do not claim all search stays on device. |
| App activity / App interactions | REVIEW | Verify | App functionality or Analytics if used for app-health measurement | Cloud revision/feature activity and request logs are not automatically a page-view analytics SDK; inspect actual retained interactions and provider use. |
| App info and performance / Diagnostics, other app performance data | REVIEW | Verify | Fraud prevention/security/compliance, App functionality or Analytics only if actual use | Authentication/network/error/latency records at infrastructure; identify retained fields/purpose. No crash-reporting SDK in reviewed dependencies; don't select Crash logs unless evidence of collection. |
| Device or other IDs | REVIEW | Verify | App functionality, security | No explicit hardware/ad ID access in reviewed native source; account UUID is User IDs. Browser push endpoint/keys are web-only diagnostic, not automatically Android collection. Inspect SDK, OS and actual runtime for device/install/session identifiers. Attempt UUID alone is not a device identifier. |
| Location / Approximate or precise | REVIEW approximate only if provider actually derives location; no precise permission/path found | Verify | Actual use only | IP/network metadata can be logged; determine whether it is used to infer/store user location. Schedule date/region can be a lookup parameter without representing user's location. Never assume precise location collection. |
| Files and docs | NO PATH for app-initiated upload of original file | Not applicable if verified | App functionality if path changes | JSON backup export / restore via local OS picker. Synced library content classified above; verify OS backup and whether any file bytes leave independently of user-directed export. |
| Messages, contacts, calendar, photo/video/audio, health/fitness, installed apps, web browsing history, financial info | NO PATH in reviewed source; payment change triggers re-audit | Not applicable if verified | Actual use only | No matching native permission/dependency found, no Gmail/Drive/contacts access, no billing. Generic notes are disclosed as user content rather than guessing every possible sensitive string. Verify provider data, browser navigation and final release. |

### Sharing decision register — not safe to submit "no data shared" yet

| Recipient | Evidence/working position | Required verification |
|---|---|---|
| Supabase | Auth/storage/Edge service on FRAME's behalf, not inherently sale/sharing under Play definition if processor exception actually applies | Review contract/data processing role, subprocessors, retention and any own-purpose uses. |
| Google sign-in | User invokes Google authentication; external browser for native. | Verify sign-in data/SDK flow and specific user-initiated/processor exception. |
| Catalog/schedule providers (Jikan, AniList, TVmaze, Tenrai, TMDB where reachable/configured; legacy proxy paths) | May receive anime titles, identifiers or query and IP/request metadata directly; provider role unknown | Runtime synthetic traffic capture plus terms/retention, exact enabled providers, independent uses and exceptions. Conservatively disclose applicable sharing if not verified exempt. No actual user library inspected. |
| Hosting/access, browser push and OS | Vercel hosting/access logs and push provider have distinct platform flows. Android native 153 web push not active. Android auto-backup enabled at manifest level. | Distinguish released Android vs web, privacy/security purposes, provider roles and any required declaration; verify backup scope. |
| Future payment partners | None configured | No live payment integration or account yet. Re-open data worksheet when merchant and checkout selected. |

## Future Apple App Privacy — conditional baseline (not applicable to PWA alone)

| Apple category / data type | Likely disclosure if feature survives iOS build | Link to user | Purpose |
|---|---|---|---|
| Contact Info / Email Address | Yes | Linked | App Functionality |
| Contact Info / Name | When actual Google profile includes it | Linked | App Functionality |
| Identifiers / User ID | Yes | Linked | App Functionality |
| User Content / Other User Content | Yes — cloud sync notes, lists, ratings, progress | Linked | App Functionality; Product Personalization only if actually used |
| Usage Data / Product Interaction or Other Usage Data | Review — account watch action and retained interaction logs | Linked where owner/device link exists | App Functionality; Product Personalization / Analytics only if actual use |
| Search History / Search History | Review — online searches retained or otherwise meeting Apple collection definition | Do not mark unlinked without de-identification proof | App Functionality |
| User Content / Customer Support | Review: publisher receives voluntary assistance by external email; disclose qualifying in-app/support collection | Linked when contact/account associated | App Functionality |
| Diagnostics / Other Diagnostic Data, Performance Data, Crash Data | Review actual retention/purpose; no dedicated crash SDK in current repo | Verify linkage, default to linked if associable | App Functionality or Analytics according to actual purpose |
| Identifiers / Device ID; Location / Coarse Location; Other Data Types | Review if push/device/session/technical IDs or location inferred from IP meet definitions | Verify | Actual purpose only |
| Purchases / Purchase History | **Not in 154; add for paid native features** | Expected linked to account or purchaser for entitlements | App Functionality |
| All other data types | No reviewed source path for photos, audio, browsing history, medical, contacts, payment card details, etc. | Verify final iOS app and partners | Actual purposes |

Tracking (Apple definition): current source does not implement advertising attribution, cross-company targeted-ad profiles or data-broker sharing. **Proposed No tracking only after verifying third-party SDKs/services and final binary.** Do not request ATT solely for normal account sync, and do not claim anonymous data if linked to account by FRAME or partner. Apple optional disclosure exception is narrow; main feature opt-in does not itself exempt data.

## Release gate and verification runbook

1. Pin final app and released product/version. Audit merged manifest, dependency tree, OS backup rules, bundled WebView, native bridges and exact online endpoints. Inspect static dependency graph and record network metadata only (synthetic account and items; do not capture tokens, notes or real credentials in logs). Exercise guest, sign-in, opt-in sync, cloud read, catalog search/detail/fallback, native reminders, export, cancel/revoke and deletion. Review partner logs/retention, purposes/roles; test HTTPS including redirects and failure cases. Confirm target API and current store policies.
2. Resolve data protection contracts, provider/catalog commercial rights, legal publisher name, effective date, support responsibility, public worldwide HTTPS Privacy Policy and deletion path without login, real deletion processing times, backup/receipt/log retention and region/age requirements. Verify new preview Google redirect and actual mobile sessions. Apple native project still not present.
3. Decide pricing, legal seller country/merchant eligibility, native store billing and web payment provider before final policy/labels. Verify test-only purchase/restore/cancel/refund, provider-side payment verification, entitlement lifecycle and account deletion with billing active; no real charge/test with real cards without explicit approval.
4. Review final store answers against actual build and all active distribution regions/tracks. Submit only with owner approval; no store account or billing enrollment or tax agreement undertaken in this milestone.

## Official form sources, reviewed 27 December 2026
- Google Play Data Safety form definitions: https://support.google.com/googleplay/android-developer/answer/10787469
- Google Play User Data: https://support.google.com/googleplay/android-developer/answer/10144311
- Google Play deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Apple App Privacy Details: https://developer.apple.com/app-store/app-privacy-details/
- Apple Manage App Privacy: https://developer.apple.com/help/app-store-connect/manage-app-information/manage-app-privacy
- Prior policy and data map: tools/FRAME-154-LEGAL-READINESS.md.
