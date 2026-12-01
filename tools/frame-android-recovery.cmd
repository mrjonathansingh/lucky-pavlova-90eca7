@echo off
REM FRAME Android debug-build data rescue for Windows with Android Platform Tools.
REM KEEP all TAR backups private. Requires USB debugging and the original APK.
setlocal
set "APP=app.frame.anime"
set "ACTION=%~1"
if "%ACTION%"=="" set "ACTION=backup"
set "ARCHIVE=%~dp0FRAME-android-private-backup.tar"
if not "%~2"=="" set "ARCHIVE=%~2"
where adb >nul 2>&1 || (echo Install Android Platform Tools and put adb on PATH.& exit /b 2)
where tar >nul 2>&1 || (echo Windows tar is missing.& exit /b 2)
adb get-state >nul || (echo Connect and authorize the phone.& exit /b 3)
adb shell run-as %APP% id >nul 2>&1 || (echo Existing FRAME cannot be accessed. DO NOT uninstall it.& exit /b 3)
if /I "%ACTION%"=="backup" goto backup
if /I "%ACTION%"=="restore" goto restore
echo Usage: frame-android-recovery.cmd backup ^| restore [archive.tar]
exit /b 2

:backup
if exist "%ARCHIVE%" (echo Backup exists already; will not overwrite: "%ARCHIVE%"& exit /b 3)
adb shell am force-stop %APP% >nul
echo Copying FRAME private data to "%ARCHIVE%"...
adb exec-out run-as %APP% tar -cf - . > "%ARCHIVE%"
if errorlevel 1 (echo Backup FAILED. DO NOT uninstall FRAME.& exit /b 4)
tar -tf "%ARCHIVE%" >nul 2>&1
if errorlevel 1 (echo Invalid archive. DO NOT uninstall FRAME.& exit /b 4)
tar -tf "%ARCHIVE%" | findstr /i "app_webview Local.Storage" >nul
if errorlevel 1 (echo FRAME localStorage was not found. DO NOT uninstall FRAME.& exit /b 4)
echo BACKUP VERIFIED. Keep this TAR file private and safe.
exit /b 0

:restore
if not exist "%ARCHIVE%" (echo Archive missing. No changes made.& exit /b 4)
tar -tf "%ARCHIVE%" >nul 2>&1
if errorlevel 1 (echo Invalid archive. No changes made.& exit /b 4)
echo WARNING: This overwrites the new FRAME installation's private app data.
echo Use only AFTER backup is verified and a new APK is installed.
set /p "CONFIRM=Type RESTORE to proceed: "
if /I not "%CONFIRM%"=="RESTORE" (echo Cancelled.& exit /b 0)
adb shell am force-stop %APP% >nul
set "SAFETY=%ARCHIVE%.before-restore.tar"
if not exist "%SAFETY%" (
  adb exec-out run-as %APP% tar -cf - . > "%SAFETY%"
  if errorlevel 1 (echo Safety backup FAILED. No restore performed.& exit /b 5)
  tar -tf "%SAFETY%" >nul 2>&1
  if errorlevel 1 (echo Safety backup invalid. No restore performed.& exit /b 5)
)
adb exec-in run-as %APP% tar -xf - < "%ARCHIVE%"
if errorlevel 1 (echo Restore failed. Keep your original archive.& exit /b 6)
echo Restore transferred. Open FRAME and verify your saved episodes.
exit /b 0
