# FRAME release isolation

Do not push new features directly to main. Work on develop/frame-next or a narrowly scoped feature branch and review a diff before release. Main is the live release branch. The checkpoint branches are recovery snapshots, not a claim that every feature has been tested.

- checkpoint/frame-132-user-confirmed: statue restoration confirmed by the user.
- checkpoint/frame-137-current: last deployed source candidate; known Settings regression.
- FRAME 136 (e2e5dea76943bafdbc66e2695f5add9bea4bd96c): user-requested Settings visual reference, including the world chooser.

Protected behavior: saved watchlist IDs and progress; ratings and collections; import/export merge behavior; original statue, home and ice artwork; episode detail navigation; notifications and permissions; five-tab navigation; existing world selections. Keep edits targeted. A changed protected feature requires explicit scope and focused tests. No unrelated visual changes.

Release gate: run all Node tests and syntax checks; compare at mobile and desktop widths; check all five tabs in both directions, return from detail screens, test backup/restore with fixture data, and check artwork across worlds. Verify Android compilation and signing continuity; actual device results require device testing. Never claim these checks passed without evidence. User approves the preview before main is updated. Keep recovery commits unchanged.

Current recovery scope: restore FRAME 136 Home, Settings and world picker from actual source; remove FRAME 137 Home scripts/styles; retain Settings mode fix. Candidate build 138 avoids APK downgrades and stale caches. No main update until user approval. Verify artwork, tab switching and APK before claiming stability.
