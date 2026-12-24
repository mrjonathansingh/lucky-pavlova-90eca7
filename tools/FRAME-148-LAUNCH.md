# FRAME 148 — launch readiness
Status: private beta, not public/store release. Do not promote main or turn off verification to work around email restrictions.

## Implemented in this isolated preview
- Original four worlds and local tracker retained. Supabase Free only.
- Verified-email account check; signup UI requires a 12-character or longer password (72 UTF-8 byte limit). The client policy is not a substitute for server-wide policy.
- Password change uses managed reauthentication in an isolated nonpersistent SDK session, then signs that separate session out. No password is saved or transmitted to another service.
- Owner-only deletion request, cancellation, status and database trigger pausing new cloud snapshots while pending. Exports remain available. A request is not actual deletion; user has an explicit confirmation and status. No automatic account/data deletion or unconfigured support email.
- Account privacy information distinguishes synced data, local data, and provider storage region. No new data categories uploaded by this milestone.
- Existing 147.3 compact backups, revision checks and opt-in sync. Current beta and previous Android packages install side-by-side.
- User must still test on actual devices. Automated checks and a browser preview do not establish device compatibility.

## Public launch gates
- [ ] Set and verify stable HTTPS public hostname, Supabase Site URL and redirect allowlist. Current protected Vercel deployment link is temporary and not a public release URL.
- [ ] Choose public auth delivery: free-tier SMTP provider with verified sender/domain or supported social identity provider. Default Supabase email is project-team-only and heavily rate-limited. Do not disable email verification as a shortcut.
- [ ] Configure server-side password policy and abuse prevention (rate limits, CAPTCHA if appropriate). Security advisor warns leaked-password protection is disabled; evaluate a no-cost mitigation before choosing broader public access. No paid plan without owner approval.
- [ ] Implement and verify email password-reset/recovery flow once actual mail and redirect configuration works.
- [ ] Confirm user can create/verify account and sign in, then enable sync from iPhone and Android using the same account. Verify offline edit and reconnect, conflict, pause, logout, backup import/export. Use fixture watchlist data. No shared account password in chat.
- [ ] Complete account deletion operational workflow: authorized backend processing of pending requests, associated cloud state/history and auth account removal, session revocation as appropriate, confirmation to user, retention/disclosures, reliable request handling. The current beta records a real pending request but does not execute deletion.
- [ ] Publish accessible external account deletion page on stable URL (Google Play) and final support contact. The current protected beta is not suitable for public policy links.
- [ ] Finalize official legal publisher identity, support contact, privacy policy, terms and data safety disclosures. Confirm provider license/rights for anime information/posters and all artwork; review current APIs and associated terms.
- [ ] Confirm physical Android signing/device distribution, Apple build or PWA release strategy, store listing and accessibility. APK here is an isolated debug build, not an App Store or Play Store release.
- [ ] Run regression on original tracker behavior, all five navigation tabs, all worlds, offline state and account flows. Known prior search input issue requires actual retest; no blanket visual or device pass claims.
- [ ] Owner approves release and production promotion. Keep FRAME 138 recovery baseline and locked artwork intact until explicitly authorized.

## Official policy references
- Apple account deletion: https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/
- Google Play user data and deletion: https://support.google.com/googleplay/android-developer/answer/10144311
- Supabase custom SMTP: https://supabase.com/docs/guides/auth/auth-smtp
- Supabase redirect URLs: https://supabase.com/docs/guides/auth/redirect-urls
- Supabase password security: https://supabase.com/docs/guides/auth/password-security

## Device beta checklist for the owner
1. Install the separate APK or open the web beta, go to Settings → Account & cloud sync.
2. Sign in with your verified FRAME test account. Do not share its password in chat.
3. Add a fictional/test watchlist entry from the catalog, mark episode progress, enable sync only if you want that actual test list uploaded.
4. Sign into another device/browser using the same account, enable sync, confirm progress and favorites match.
5. Pause syncing; change a test entry offline; reconnect and verify the merge. Export a backup before testing recovery.
6. Verify sign-out leaves local progress on that device. Never request deletion on your real account solely to test a feature. Deletion request checks are run with synthetic rollback-only identities.

## Boundaries
This preview does not open public signup or configure SMTP/OAuth/redirects, submit to either app store, set a paid plan, or change production. Real signup email delivery, actual login, physical device behavior and completed account deletion remain launch blockers, not passed tests.
