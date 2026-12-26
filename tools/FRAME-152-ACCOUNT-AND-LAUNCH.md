# FRAME 152 — account processing, device readiness, and launch materials
User requested acceleration of the previously approved non-catalog readiness work (26 December 2026). Separate 151 descendant. No changes to source world artwork, frozen controllers, production, catalog identities or data sources.

## Implemented and verified on isolated FRAME 147 Beta database
- The existing verified owner request, cancellation and write pause remain. A fresh random receipt is assigned only for a pending request and rotated on cancellation/re-request.
- The processor is database-admin-only (postgres), SECURITY INVOKER, one explicitly confirmed owner/receipt pair per transaction. It locks the same owner request/cancel key, fails closed for stale/cancelled/wrong requests or unexpected owned Storage objects, deletes the Auth identity, verifies cascading state/history/request/session removal, and only then records a hashed anonymous receipt. No service key is in the app. Existing JWTs may remain valid until their expiry, but deleted users' cloud rows/requests are gone, foreign keys prevent recreation under the deleted ID, and verified account mutations fail.
- The new receipt checker has no access to account identities, exposes only a completion boolean for a high-entropy receipt and expires at 30 days. The receipt is displayed only while its owner has a pending request. Guest lookup sends only the entered code. Receipt hashes are purged on subsequent processing; operator must run the expiration cleanup routinely.
- Migration and synthetic tests were verified in a rollback transaction, migration installed in the isolated Free beta, then the synthetic tests passed again after installation. No actual account processed. Database security advisor reports deliberate RLS-without-policy info for the inaccessible receipt table and pre-existing leaked-password protection warning.

## Operator procedure — no automatic deletion or bulk processing
Only an authorized FRAME operator may review actual pending requests. Verify intended project ref and owner-initiated request. Confirm the user received/saved the receipt via the new client before processing older beta requests. Do not log or publish owner identifiers, email or receipts. In the database administration interface, process the exact current verified request in a single transaction using the private function:
```sql
select frame147_private.process_deletion(
 '<reviewed-user-uuid>'::uuid, '<current-pending-receipt>'::uuid,
 'DELETE ONE FRAME ACCOUNT'
);
```
Only TRUE means committed processing after the transaction succeeds. FALSE means no matching pending request. Errors roll back and require review. The user can check completion without signing in from the generated account-deletion page or guest Settings. Never perform a deletion on an actual account as a test. Clean expired hashes routinely with an admin-only DELETE of expired rows; receipt status already refuses expired hashes. Before public availability, finalize response timeframe, operator responsibility, backup/log retention, and completion support workflow. No paid services or public deletion processing schedule enabled.

## Device and distribution readiness
- New read-only notification setup check distinguishes permission, worker and native states and refreshes after returning from system settings. Existing test notification remains explicit. A strictly validated Web Push receiver is installed in the generated service worker, but subscription registration, VAPID credentials, backend delivery and episode scheduling are not active. Do not represent closed-app iPhone push as delivered.
- Candidate build includes privacy/terms/support and a standalone receipt check page. The policy pages are review drafts with unknown publisher/contact/effective-date clearly marked, noindex, no public deployment. The public deletion resource needs stable HTTPS and a confirmed processing timeframe; the web app supplies the existing real request UI. Review store policies and jurisdiction before publication.
- Android compile is opt-in using the existing isolated OAuth-compatible beta application ID, version code 15200. Default production code/signing remain unchanged. CI validates compilation and debug signature only; no APK uploaded to the public GitHub repository. A private signed/tester distribution and real phone tests are still necessary. Do not uninstall an existing install to work around signing differences; export an independent backup first.
- Browser CI covers four worlds/two widths, guest entry, search, receipt-page mocks, draft pages and a fictional two-device sync rehearsal. Real Google account consent/return, cloud cross-device sync and actual Android/iPhone notification receipts require the controlled device test.

## Official references for launch review
- https://supabase.com/docs/guides/auth/managing-user-data
- https://support.google.com/googleplay/android-developer/answer/10144311
- https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion
- https://supabase.com/docs/guides/auth/password-security

## Device test sequence
1. Choose guest in the beta, test Home/Discover/Schedule/My List/Settings. Use disposable tracker items, never real private notes.
2. Sign in with your Google test account, explicitly enable sync, add fixture progress. Repeat with the same account on a second device. Change different fields offline and reconnect; then test a conflicting change and choose the desired value. Export a backup and sign out. Verify local progress remains.
3. In Android Settings → Notifications, check setup and send a test, then verify actual delivery while backgrounded. On iPhone use Safari Add to Home Screen, open the installed app, allow notifications through explicit action, then send the foreground test. Closed-app delivery remains unavailable.
4. With a disposable account only, request deletion, copy receipt, cancel, request again, and ensure old receipt differs. An authorized operator may process only this explicitly confirmed disposable account. Check completion as guest. Do not use your primary account.
