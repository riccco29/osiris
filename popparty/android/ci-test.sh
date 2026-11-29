#!/usr/bin/env bash
# Test sur émulateur Android (lancé par le workflow GitHub) : installe l'APK, laisse l'application démarrer
# son serveur Node.js intégré, puis joue quelques jeux depuis l'extérieur via le réseau de l'émulateur.
set -uxo pipefail
APK="${1:-PopPartyTV-emulator.apk}"
OUT="$(realpath -m "${2:-ci-out}")"  # chemin absolu : le script change de dossier plus bas
mkdir -p "$OUT"
FILTER='PopParty|fr\.popparty|FATAL EXCEPTION|UnsatisfiedLink|Fatal signal|SIGSEGV|SIGABRT|libnode|libc\+\+|backtrace|#0[0-9] pc|Process .* has died|ActivityManager.*popparty|ANR in'

adb install -r "$APK"
adb logcat -c
adb shell am start -n fr.popparty.tv/.MainActivity
adb forward tcp:3000 tcp:3000

ok=0
for i in $(seq 1 60); do
  if curl -fsS -m 3 http://127.0.0.1:3000/api/info > "$OUT/info.json"; then ok=1; break; fi
  if [ "$i" = 8 ] || [ "$i" = 20 ]; then
    echo "--- diagnostic à l'essai $i ---"
    adb shell "ps -A | grep -i popparty"
    adb logcat -d | grep -E "$FILTER" | grep -v AppsFilter | tail -40
  fi
  sleep 2
done
adb logcat -d > "$OUT/logcat.txt"
adb exec-out screencap -p > "$OUT/screen-1.png" || true
if [ "$ok" != 1 ]; then
  echo "❌ le serveur embarqué ne répond pas"
  adb shell "ps -A | grep -i popparty"
  grep -E "$FILTER" "$OUT/logcat.txt" | grep -v AppsFilter | tail -120
  exit 1
fi
echo "✅ serveur joignable : $(cat "$OUT/info.json")"

# La page TV et la page des téléphones sont servies
curl -fsS -m 5 http://127.0.0.1:3000/tv | head -c 120
curl -fsS -m 5 http://127.0.0.1:3000/play | head -c 120

# Parties de test (un joueur + robots)
cd "$(dirname "$0")/.."
node tests/remote-check.mjs http://127.0.0.1:3000 all
status=$?

# Redémarrage automatique : l'appli se relance toute seule (nouveau processus) et le serveur répond de nouveau
echo "--- test du redémarrage automatique ---"
adb shell am force-stop fr.popparty.tv
sleep 2
adb shell am start -n fr.popparty.tv/.MainActivity --ez restarttest true
for i in $(seq 1 40); do curl -fsS -m 2 http://127.0.0.1:3000/api/info > /dev/null && break; sleep 1; done
pid1=$(adb shell pidof fr.popparty.tv | awk '{print $1}')
echo "pid avant la relance : $pid1"
restarted=0
for i in $(seq 1 60); do
  sleep 2
  pid2=$(adb shell pidof fr.popparty.tv | awk '{print $1}')
  if [ -n "$pid2" ] && [ "$pid2" != "$pid1" ] && curl -fsS -m 2 http://127.0.0.1:3000/api/info > /dev/null; then restarted=1; break; fi
done
if [ "$restarted" = 1 ]; then
  echo "✅ l'appli s'est relancée toute seule (pid $pid1 → $pid2) et le serveur répond"
  node tests/remote-check.mjs http://127.0.0.1:3000 quiz,oie || status=1
else
  echo "❌ l'appli ne s'est pas relancée"
  adb logcat -d | grep -E "$FILTER|redémarrage|Restart" | tail -40
  status=1
fi

sleep 6
# Mémoire réellement utilisée par l'appli (serveur Node + WebView + jeux) : utile pour les télés à peu de RAM
{
  echo "=== dumpsys meminfo fr.popparty.tv ==="
  adb shell dumpsys meminfo fr.popparty.tv | head -45
  echo "=== mémoire totale de l'émulateur ==="
  adb shell "grep -E 'MemTotal|MemAvailable' /proc/meminfo"
  echo "=== processus de l'appli (RSS en Ko) ==="
  adb shell "ps -A -o PID,RSS,NAME | grep -E 'popparty|webview|chrome|sandboxed' "
} > "$OUT/memoire.txt" 2>&1 || true
cat "$OUT/memoire.txt"
adb exec-out screencap -p > "$OUT/screen.png" || true
adb logcat -d > "$OUT/logcat.txt"
exit $status
