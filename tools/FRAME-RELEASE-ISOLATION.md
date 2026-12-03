# FRAME 138 approved baseline

User approved FRAME 138 after the Home and Settings recovery. Immutable commit reference: a064b0858f1345761f2bf377786681f82d18de99. Recovery branch: checkpoint/frame-138-approved. Main remains at this baseline until a separately tested release is approved. Develop only on develop/frame-139 or a dedicated feature branch.

Do not redesign or refactor existing screens as incidental work. Preserve Home, Discover, Schedule, My List, Settings (FRAME 136 layout), five-tab navigation, all existing worlds and original artwork (especially the smiling statue), episode details and watched progress, ratings, collections, backups/import, notifications, local storage keys, APK signing and update compatibility.

Before any 139 work: obtain user-approved feature scope, record exact permitted paths and approval rationale in tools/frame-139-scope.json. Do not authorize unrelated changes. The scope gate compares every changed path against the approved baseline, including deletions and additions. Never change or bypass the gate to make a feature pass. A new CSS file can still override old screens: scope checking is not a substitute for visual and behavioral tests.

Before release: run regression gate, test all five tabs, artwork, episode tracking, rating/collections, backup/import using fixture data, and verify mobile/desktop layout, APK compilation and signing continuity. Actual device results require actual device testing. Obtain user approval before updating main. Do not claim a live preview or successful build without verification. No forced update or deletion of the checkpoint.

Earlier recovery snapshots remain available: checkpoint/frame-132-user-confirmed, checkpoint/frame-137-current. FRAME 138 is the current user-approved reference, not an assertion of exhaustive testing.

GitHub branch protection and required checks must be configured separately in repository settings; this workflow by itself does not prohibit a direct push.

## Crimson Blade freeze — 139.12
User explicitly requested locking Crimson Blade for later refinement. Exact recovery commit: 28ec0a99a6fa2c73ff1247df2fb8de12c593402f. Branch: checkpoint/crimson-blade-13912. Existing preview remains unchanged. This is a freeze, not final design approval. The manifest tools/crimson-blade-lock.json and regression tests freeze 15 files, including shared theme controllers and all six scene assets and five illustrated swords. New world work must use separate narrowly scoped assets, CSS and controllers; never override the blade world from another stylesheet or alter the existing navigation or data. Run the full regression suite and compare actual Crimson Blade rendering with the checkpoint on mobile and desktop before any release. Hash checks detect direct modifications, not all indirect overrides. Do not bypass or edit the lock without explicit user approval. Retain the immutable recovery commit. The existing 138 baseline and main remain unchanged.
