# FRAME 149 — email readiness beta

This is a separate test installation, not a release. Supabase remains on the isolated free project. Default SMTP is restricted to team addresses and rate-limited. The public code flow is **disabled** in connection.json until the owner's free sender and templates have been configured and real delivery confirmed. No SMTP keys or service-role credentials belong in this repository or the app.

## Owner setup (do not enable paid products)

1. Choose a transactional email provider with a verified sender (e.g. Brevo Free; currently 300 sends/day). Finish the provider’s sender verification, account approval and domain authentication if required. Do not send credentials in chat.
2. In the isolated Supabase project Auth → SMTP settings, enter the provider's SMTP host, port, username, SMTP key and verified FROM address directly in the dashboard. Keep email confirmation enabled; do not bypass verification.
3. In Auth → Email templates, modify **Confirm signup** and **Reset password** to include the managed six-digit token. Example bodies:

   Confirm signup: `<h2>Confirm your FRAME account</h2><p>Your one-time verification code is <strong>{{ .Token }}</strong>.</p><p>Return to FRAME and enter it. If you did not request this, ignore this email. Never share this code.</p>`
   
   Reset password: `<h2>Reset your FRAME password</h2><p>Your one-time recovery code is <strong>{{ .Token }}</strong>.</p><p>Enter the code in FRAME’s Forgot password panel. If you did not request this, ignore this email. Never share this code.</p>`

   Preserve or include existing safe confirmation links during transition for older builds if needed; test that email scanners do not consume links. Keep rate limits and code expiry enabled. Use only verified sender identity; do not claim delivery until received.
4. Test real mail to a non-team mailbox you control: create an account, receive code, confirm code, sign in; request recovery, receive second code, verify, set new password, sign in. Verify wrong/expired/reused codes, resend, no shared session or tracker mutation and no unintended account creation.
5. Only after successful end-to-end tests, set `emailCodesReady:true` in isolated preview connection and re-test both Android and iPhone web. Do not deploy this flag to production without approval. If the sender fails, turn flag off while retaining existing sign-in.

Code verification occurs only at Supabase. The recovery client is memory-only, with automatic URL detection and token refresh disabled, and signs out locally. No recovery or confirmation code or password is written to storage or logs. A recovery request is not proof of delivery. The local automated tests use fixtures, not real mail.
