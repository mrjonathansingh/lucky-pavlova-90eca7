# FRAME Android — Data-safe upgrade recovery

**Do not uninstall a debug-signed FRAME APK until your data is backed up and verified.**

## Why normal updates may fail

FRAME 115–122 are Android test APKs built by GitHub Actions. Each new runner may use a different Android debug certificate. Android does not permit a package installed with one signing certificate to be updated with another. Creating a new release certificate does **not** retroactively match older APKs.

## Rescue existing FRAME data

The old test APK is debuggable, so if you have a computer and USB debugging enabled, Android's `run-as` command can read its private files without rooting the phone. This is a recovery path; test on your actual Samsung before removing the old APK. It is not a guarantee on every Android device or policy setup.

1. Install Android SDK Platform Tools (`adb`) on a trusted Windows, macOS or Linux computer.
2. Connect your Samsung phone by USB, enable *Developer options → USB debugging*, and accept the computer prompt.
3. Run `adb devices` to confirm the phone appears as authorized.
4. From this folder run **backup only**:
   - Windows Command Prompt: `frame-android-recovery.cmd backup`
   - macOS/Linux: `bash frame-android-recovery.sh backup`
5. A nonempty `FRAME-android-private-backup.tar` must be produced and pass the archive and WebView-data checks. Copy it to another safe location. It contains private app data and **must not be uploaded to public GitHub**.
6. **Only after** confirming the backup, you may uninstall the old test APK, install a replacement under the **same package ID** `app.frame.anime`, and run:
   - Windows: `frame-android-recovery.cmd restore`
   - macOS/Linux: `bash frame-android-recovery.sh restore`
7. Open FRAME. Confirm that saved anime, watched counts, and episode progress are present. Retain the original archive until satisfied.

Both scripts **refuse to overwrite an existing backup**, ask for explicit confirmation before restore, and make an extra backup of the new installation before replacing its files.

## Persistent signing for future upgrades

Create one private release-signing keystore **on your own trusted computer** with `keytool`. Store it safely offline and configure these GitHub Actions **repository secrets** in the FRAME repository:

- `FRAME_KEYSTORE_BASE64`: base64 encoding of the entire keystore file, as one line (do **not** commit it to Git).
- `FRAME_KEYSTORE_PASSWORD`: keystore password.
- `FRAME_KEY_ALIAS`: private key alias.
- `FRAME_KEY_PASSWORD`: private key password.

The Android workflow uses these secrets to build `assembleRelease` with the same key each time. Before distributing a release, verify its signing certificate fingerprint using Android's `apksigner verify --print-certs FRAME-123.apk` and compare against the previously distributed release certificate. **A debug APK and a release APK are not interchangeable updates.** Maintain the original key and its backups indefinitely.

Without all four secrets, the workflow deliberately produces a **test APK** and warns that it may not update older builds. Never publicly publish the keystore or its passwords.

## Backup JSON

FRAME 122+ also offers *My List → Backup my list*, using Android's native Save As document chooser, and allows reimporting a JSON backup. Use that feature whenever your installed app supports it. It is an easier data-only backup path than the complete ADB archive.

