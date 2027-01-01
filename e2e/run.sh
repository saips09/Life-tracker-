#!/usr/bin/env bash
# Runs inside reactivecircus/android-emulator-runner. Installs the APK, records the
# screen and logcat, runs every Maestro flow in e2e/flows, then gathers evidence.
set -u
PKG=com.saips09.liftlog
OUT="$PWD/e2e-out"
APK=android/app/build/outputs/apk/release/app-release.apk
mkdir -p "$OUT/shots" "$OUT/video" "$OUT/maestro"
export MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_DRIVER_STARTUP_TIMEOUT=180000

adb wait-for-device
# Let the system settle so launcher ANRs do not land on top of the app under test.
for i in $(seq 1 60); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = "1" ] && break; sleep 2; done
adb shell settings put global hide_error_dialogs 1 || true
adb shell settings put secure show_first_crash_dialog_dev_option 0 || true
sleep 20
adb shell input keyevent KEYCODE_HOME
adb shell am broadcast -a android.intent.action.CLOSE_SYSTEM_DIALOGS > /dev/null 2>&1 || true
adb shell getprop ro.build.version.release > "$OUT/device.txt"
adb shell wm size >> "$OUT/device.txt"
adb shell wm density >> "$OUT/device.txt"
ls -la "$APK" | tee -a "$OUT/device.txt"

adb install -r "$APK" 2>&1 | tee "$OUT/install.txt"
adb logcat -c
adb logcat -v threadtime > "$OUT/logcat-full.txt" 2>&1 &
LOGCAT=$!

# screenrecord stops at 180 s, so record back-to-back segments until told to stop.
( i=1; while [ ! -f "$OUT/.stop" ] && [ $i -le 12 ]; do adb shell screenrecord --bit-rate 3000000 --time-limit 170 /sdcard/rec$i.mp4; i=$((i+1)); done ) &
REC=$!

adb shell dumpsys gfxinfo $PKG reset > /dev/null 2>&1 || true

maestro --version > "$OUT/maestro-version.txt" 2>&1 || true
OUTFLAG="--debug-output"
maestro test --help 2>&1 | grep -q -- "--test-output-dir" && OUTFLAG="--test-output-dir"

: > "$OUT/summary.txt"
FAIL=0
for f in e2e/flows/*.yaml; do
  name=$(basename "$f" .yaml)
  echo "=== $name" | tee -a "$OUT/summary.txt"
  start=$(date +%s)
  if maestro test "$f" --format junit --output "$OUT/maestro/$name.xml" $OUTFLAG "$OUT/maestro/$name" > "$OUT/maestro/$name.log" 2>&1; then
    echo "PASS $name ($(( $(date +%s) - start ))s)" | tee -a "$OUT/summary.txt"
  else
    FAIL=1
    echo "FAIL $name ($(( $(date +%s) - start ))s)" | tee -a "$OUT/summary.txt"
    tail -40 "$OUT/maestro/$name.log" >> "$OUT/summary.txt"
    adb exec-out screencap -p > "$OUT/shots/FAIL-$name.png" || true
  fi
  # Did the app die during this flow?
  adb shell pidof $PKG > /dev/null && echo "  app alive after $name" >> "$OUT/summary.txt" || echo "  APP NOT RUNNING after $name" >> "$OUT/summary.txt"
done

adb shell dumpsys gfxinfo $PKG > "$OUT/gfxinfo.txt" 2>&1 || true
adb shell dumpsys meminfo $PKG > "$OUT/meminfo.txt" 2>&1 || true
adb exec-out screencap -p > "$OUT/shots/zz-final.png" || true

touch "$OUT/.stop"
adb shell pkill -INT screenrecord || true
sleep 4
kill $REC 2>/dev/null || true
for i in $(seq 1 12); do adb pull /sdcard/rec$i.mp4 "$OUT/video/" > /dev/null 2>&1 || break; done
kill $LOGCAT 2>/dev/null || true

# Screenshots taken by takeScreenshot land relative to the working directory.
find . e2e e2e/flows e2e/subflows "$HOME/.maestro" -maxdepth 6 -name '[0-9][0-9]-*.png' -not -path '*/node_modules/*' -not -path './android/*' -not -path './e2e-out/*' -exec cp {} "$OUT/shots/" \; 2>/dev/null || true
echo "--- where screenshots landed:" >> "$OUT/summary.txt"
find "$HOME" /tmp "$PWD" -name '02-today.png' -not -path '*/node_modules/*' 2>/dev/null | head -5 >> "$OUT/summary.txt" || true
find "$HOME" /tmp "$PWD" -name '[0-9][0-9]-*.png' -newer e2e/run.sh -not -path "$OUT/*" -not -path '*/node_modules/*' 2>/dev/null -exec cp {} "$OUT/shots/" \; || true
find "$OUT/maestro" -name '[0-9][0-9]-*.png' -exec cp {} "$OUT/shots/" \; 2>/dev/null || true

# Evidence digest
grep -E " (E|F) |ReactNativeJS|AndroidRuntime|FATAL|Exception|ReactNative" "$OUT/logcat-full.txt" | grep -v -E "chatty|GoogleApiManager|Finsky|GmsClient|WindowManager: Exception|hwcomposer|EGL_emulation" > "$OUT/logcat-app.txt" || true
grep -E "ReactNativeJS|AndroidRuntime|FATAL EXCEPTION|SoLoader|hermes|Reanimated|Worklets" "$OUT/logcat-full.txt" > "$OUT/logcat-rn.txt" || true
{
  echo "--- FATAL count: $(grep -c 'FATAL EXCEPTION' "$OUT/logcat-full.txt")"
  echo "--- ReactNativeJS E count: $(grep -cE ' E ReactNativeJS' "$OUT/logcat-full.txt")"
  echo "--- ReactNativeJS W count: $(grep -cE ' W ReactNativeJS' "$OUT/logcat-full.txt")"
  grep -A3 -E "Janky frames|Total frames|50th|90th|95th|99th" "$OUT/gfxinfo.txt" | head -30
} >> "$OUT/summary.txt"
rm -f "$OUT/.stop"
cat "$OUT/summary.txt"
exit $FAIL
