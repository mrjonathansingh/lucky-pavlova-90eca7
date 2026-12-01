#!/usr/bin/env bash
# FRAME Android debug-build data rescue (macOS, Linux, WSL)
# Requires Android Platform Tools (adb), tar, USB debugging, and the existing
# app.frame.anime debug APK to still be installed on the Samsung phone.
# Keep the .tar file private: it includes your FRAME localStorage and progress.
set -euo pipefail
APP="app.frame.anime"
ACTION="${1:-backup}"
ARCHIVE="${2:-FRAME-android-private-backup.tar}"
command -v adb >/dev/null || { echo "Install Android Platform Tools (adb) first."; exit 2; }
command -v tar >/dev/null || { echo "tar command is required."; exit 2; }
echo "Checking connected Android phone..."
adb get-state >/dev/null
echo "Checking debug access to existing FRAME (no root needed)..."
adb shell run-as "$APP" id >/dev/null || {
  echo "Cannot access app-private data. The existing APK must be debuggable and still installed."
  echo "Do NOT uninstall FRAME. Leave the app and its data untouched."
  exit 3
}
if [[ "$ACTION" == "backup" ]]; then
  if [[ -e "$ARCHIVE" ]]; then
    echo "Archive already exists: $ARCHIVE (refusing to overwrite)"
    exit 3
  fi
  echo "Closing FRAME without erasing anything..."
  adb shell am force-stop "$APP" >/dev/null
  echo "Saving a copy of FRAME's complete private app data..."
  adb exec-out run-as "$APP" tar -cf - . > "$ARCHIVE" || {
    echo "Backup failed. Keep the original APK installed."
    exit 4
  }
  if [[ ! -s "$ARCHIVE" ]] || ! tar -tf "$ARCHIVE" >/dev/null; then
    echo "Backup integrity check failed. Do NOT uninstall FRAME."
    exit 4
  fi
  if ! tar -tf "$ARCHIVE" | grep -Eq '(^|/)app_webview/|(^|/)Local Storage/'; then
    echo "WebView localStorage not found in archive. Do NOT uninstall FRAME."
    exit 4
  fi
  echo "BACKUP VERIFIED: $ARCHIVE"
  echo "Keep this file safe. It contains private app information."
  echo "Only consider replacing the APK after copying the backup somewhere safe."
elif [[ "$ACTION" == "restore" ]]; then
  [[ -s "$ARCHIVE" ]] && tar -tf "$ARCHIVE" >/dev/null || {
    echo "Valid archive not found. No changes made."; exit 4;
  }
  echo "RESTORE requires the new FRAME APK already installed under the same app package."
  echo "It writes the saved WebView database over the new install's private data."
  read -r -p "Type RESTORE to continue (anything else cancels): " CONFIRM
  [[ "$CONFIRM" == RESTORE ]] || { echo "Cancelled. No changes made."; exit 0; }
  adb shell am force-stop "$APP" >/dev/null
  # Save a copy of the current new-install state before restoring.
  CURRENT="${ARCHIVE%.tar}-before-restore.tar"
  if [[ ! -e "$CURRENT" ]]; then
    adb exec-out run-as "$APP" tar -cf - . > "$CURRENT"
    tar -tf "$CURRENT" >/dev/null || { echo "Safety backup failed. Restore aborted."; exit 5; }
  fi
  echo "Restoring private app files..."
  adb exec-in run-as "$APP" tar -xf - < "$ARCHIVE"
  echo "Restore transferred. Start FRAME and check your collection and episodes."
  echo "If the collection is absent, DO NOT delete your original archive."
else
  echo "Usage: bash frame-android-recovery.sh [backup|restore] [path/to/backup.tar]"
  exit 2
fi
