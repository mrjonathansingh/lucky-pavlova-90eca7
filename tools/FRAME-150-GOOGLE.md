# FRAME 150 — Google sign-in beta

User chose Google rather than Brevo. No paid service, account migration, credential storage, or production release. Google is the primary sign-in path; guest and prior verified email/password account access remain available. No new email signup through this UI. Supabase remains the same isolated free beta project.

## One-time provider activation

Google Cloud Console returned HTTP 403 to the agent's browser; no Google project or OAuth client was created. A project owner must register FRAME in Google Auth Platform. Use the existing Google account, not a newly purchased service.

- Google Auth Platform clients: https://console.cloud.google.com/auth/clients
- Create/select an app-specific Cloud project (FRAME Beta); set up branding with truthful app name and owner-controlled support/contact email. Use External testing and add a controlled test account. No sensitive Gmail, Drive, Contacts or other scopes; only basic identity (openid, email, profile).
- Create a **Web application** OAuth client. Use the exact verified FRAME beta web origin once selected, and the authorized Google callback:
  `https://qgiligzuewcxngebcnmf.supabase.co/auth/v1/callback`
- In the isolated Supabase dashboard's Authentication → Providers → Google, enter the generated client ID and client secret directly into the managed provider settings. Never commit the secret, send it in chat, or include it in an APK.
- In Authentication → URL Configuration, add only the exact verified HTTPS beta redirect URL and the dedicated Android redirect `app.frame.anime.api150beta://auth/callback`. Avoid broad wildcards. The Android redirect is processed by the isolated beta package, with managed PKCE protecting the short-lived authorization code.
- Confirm the web origin and allowlist correspond to the exact deployed web beta; Vercel deployment protection must preserve the initiating user's browser session on return. Set googleAuthReady to true and add the exact web redirect to googleWebRedirects only after provider setup. Test in a limited tester preview before any release.
- Test Google sign-in, cancellation, account selection, account ownership isolation, logout, existing-account access, guest mode, no spontaneous tracker upload, and Android browser handoff/cold-start redirect on a real device, plus iPhone browser. Google publishing/brand review and privacy/support links may be necessary for public release. Do not claim real sign-in works before tests.

No cloud tables, database rules, locked artwork, or release signing keys are changed. The Android callback is only registered in the dedicated opt-in beta manifest; Google credential entry is in an external system browser, never the embedded WebView. The client uses PKCE and validates callback route and locally initiated pending flow; it does not transmit passwords to FRAME or request mailbox access. Native app link ownership should be strengthened with a verified HTTPS App Link and stable release signing before public launch.

## 150.1 limited activation
Owner confirmed client registration, provider credentials and both redirects. The exact branch web alias and native callback are activated for testing. Actual Google consent and return, real account identity and sync behavior are not yet verified. The user must add their own Google account to the external test audience if required. No paid upgrade or production promotion.
