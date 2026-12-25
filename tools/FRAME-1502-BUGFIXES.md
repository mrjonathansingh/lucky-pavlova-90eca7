# FRAME 150.2 — Visual stability beta

User report: odd anime poster rendering and delayed theme artwork. Keep all
approved scene bytes, world selections, tracker records and account behavior
unchanged. This patch is an isolated preview on the existing Google-enabled
beta branch and Android beta package.

- Poster display has a single fallback handler, one alternate exact-record
  URL per failed source, and separate loading / failed / ready states.
  Existing saved records are never rewritten by poster recovery.
- Independent home cards no longer reuse a portrait as a landscape banner.
  Genuine legacy banners remain available. The active home poster is eager.
- The selected world's existing home scene is requested in the head; the
  current section is prioritized, and remaining scenes are warmed one at a
  time after DOM readiness (not after slow remote posters load). Save-Data and 2G skip speculative warming.
- A one-hour private browser cache header on only the 24 static scene files
  prevents repeat network revalidation on tab switches.
- The versioned service worker caches only successful same-origin generated
  WebP world artwork, not sign-in, auth callbacks or provider artwork.
  Bump this generated cache version whenever the artwork changes.
- No billing, auth provider, database, storage keys or frozen artwork changes.

Automated fixture tests verify the fallback state machine, build hooks,
scene URL mapping, one-at-a-time warming, data saver and cache isolation.
Real external poster availability and exact device network/decode timing
remain device-dependent. The bundled Android beta still requires an updated
debug build; the web preview uses the existing Google callback alias.
