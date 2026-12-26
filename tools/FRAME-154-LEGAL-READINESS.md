# FRAME 154 — privacy, terms and disclosure readiness
User confirmed on 26 December 2026: intended worldwide availability subject to applicable local law; ages 13+ (subject to any higher local minimum/required consent); public privacy/support contact provided; legal publisher name deliberately pending. These are review drafts, not effective terms or a claim of worldwide compliance. No URL has been submitted to a public store or OAuth production configuration. No backend, catalog, artwork, billing, production, release-signing or account data changes. No APK artifacts published.

## Current beta data map (not a submitted Data Safety/Privacy Label form)

| Category | Actual handling | Purpose and control |
| --- | --- | --- |
| Identity and account | Managed Supabase Auth: email, ID, basic Google profile/identity where chosen, session/auth information; Google provider when authorized; not Gmail/Drive/Contacts | Sign-in and security. Guest is available; account deletion removes FRAME identity/session records, not the user's Google account. |
| Library and content | Local list/progress/favorites, metadata, ratings, notes, shelves, rewatches in browser/app storage; export under user control | Tracker. Only a verified account with explicit sync opt-in transfers the cloud snapshot. Owner-scoped state and current plus up to four previous revisions; pause is not deletion. |
| Search and schedule | Bundled catalog indexed locally, online lookup integrations may transmit title/query/source ID, date or schedule context and request/network metadata | Browse/detail/schedule; verify release-enabled provider paths and rights separately; no catalog changes in this milestone. |
| Notification | Local device permission/settings; 153 user-requested push test sends endpoint and encryption keys transiently to sender, then push provider; keeps latest account/attempt/status/rate metadata; device subscription remains until removal | Test delivery, opt-in, rate limit; no recurring remote episode scheduler. Device receipt still untested. |
| Account deletion | Verified request and temporary receipt; authorized processing removes active account data/history/test row; completion receipt stored as hash without identity and checkable 30 days; expired receipt cleanup remains operator duty | Owner request, verification, completion. Website/contact paths in draft; verified manual deletion, not an automatic timer. |
| Support and security | Information voluntarily sent to support; hosting and Auth may log IP/network/timing/error/auth events in provider infrastructure | Help, fraud prevention, security, service operations. Do not promise immediate removal from external logs or unreviewed backups. |
| Ads, analytics, financial information | No advertising SDK or billing in the current candidate; project Web Analytics not enabled as verified at review | Re-audit final bundle, provider settings and distribution before making final store declarations. |

Evidence reviewed: source modules `play-integration/account-147.js`, `sync-147.js`, `google-150.js`, `webpush-153.js`, original build/filter chain, Android wrapper, `cloud/frame147-sync.sql`, `frame1473-storage.sql`, `frame148-account-controls.sql`, `frame152-deletion.sql`, `frame153-push.sql`, beta project region and Vercel settings. Read-only aggregate schema check found no Storage buckets or database auth audit rows, but this does not establish zero external-provider logs. No user-identifying records were inspected. Supabase Free does not include scheduled daily database backups; verify any manual/external backups and logging before setting retention.

## Release checkpoints, explicitly not done by this milestone
- [ ] Legal publisher identity and legal contact details confirmed; policy effective date explicitly approved.
- [ ] Define and operate privacy inquiry and deletion handling/verification, reasonable legally compliant timing, actual provider log/backup retention, and receipt hash expiry cleanup; test with disposable verified account.
- [ ] Review intended 13+ audience, local higher age/consent requirements, regional privacy/consumer law, international processing/transfer notices and any audience/age controls needed. App-store content rating and target audience declarations are separate.
- [ ] Verify Google OAuth scopes, consent screen, exact beta redirect, provider disclosures, actual sign-in and device sync; add approved public privacy URL only when publishing.
- [ ] Audit final provider flows/SDKs/permissions, data safety and app privacy declarations, notification device receipt, security controls, rights/permissions, third-party data sources and terms. Confirm Supabase/Vercel contractual safeguards, provider retention and legal basis for actual release scope.
- [ ] Host the approved accessible legal and contact pages on a stable public HTTPS URL (no login, no geofencing, read-only). Keep beta access protection intact. Provide public outside-app account deletion request path and actual support handling. Test guest and signed-in links, mobile view, no sign-in wall, public store URL and review forms. Do not submit policy or terms until legal review and owner release approval. 
- [ ] Confirm actual approved publisher/domain/support process; final legal review of warranty/liability and jurisdiction. No choice of governing law/arbitration imposed in this draft.

## Sources for release reviewer
- Google Play User Data: https://support.google.com/googleplay/android-developer/answer/10144311
- Google Play deletion: https://support.google.com/googleplay/android-developer/answer/13327111
- Apple App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/
- Apple account deletion details: https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
- Google API Services User Data Policy: https://developers.google.com/terms/api-services-user-data-policy
- Supabase Auth audit logs: https://supabase.com/docs/guides/auth/audit-logs
- Supabase backups: https://supabase.com/docs/guides/platform/backups
- Supabase regional processing: https://supabase.com/legal/privacy-resources/data-residency-and-transfers-faq
- Vercel runtime logs: https://vercel.com/docs/logs/runtime

## Preview verification
The candidate links Privacy policy and Terms of service before initial sign-in and adds a discoverable legal/support navigation to Account & cloud sync for guests and signed-in users, independent of connection state. Existing legal pages remain noindex, hosted behind protected preview; the welcome links do not imply acceptance of review drafts. Support email is explicitly designated for eventual public use. Standalone deletion page includes email assistance for users unable to sign in. Its real deletion handling and final public endpoint remain launch gates. Policy pages do not run auth or analytics scripts.
