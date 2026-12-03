# FRAME development instructions

Read tools/FRAME-RELEASE-ISOLATION.md before changes. The approved baseline is FRAME 138 (a064b0858f1345761f2bf377786681f82d18de99). Keep main and checkpoint/frame-138-approved unchanged while developing 139. Work on develop/frame-139. Changes outside the user's approved feature scope are forbidden; review the exact diff against 138 and run the regression gate. Do not release without user approval. Preserve original artwork, saved data, and screen behavior. Do not silently alter the scope manifest or the guard to bypass checks.

Crimson Blade is frozen at 139.12 per user request, not declared visually finished. Start subsequent work from a descendant of the freeze commit; read tools/crimson-blade-lock.json. Do not modify the protected files or override Crimson Blade indirectly. Put new worlds in separately scoped files. Unlock only after explicit user approval, and preserve the recovery checkpoint.
