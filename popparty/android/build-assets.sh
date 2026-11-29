#!/usr/bin/env bash
# Prépare ce qu'il faut embarquer dans l'APK :
#   1. libnode/  : Node.js pour Android (nodejs-mobile, depuis le paquet npm nodejs-mobile-react-native)
#   2. app/src/main/assets/popparty.zip : le jeu (serveur + pages web + modules npm de production)
# Utilisé par le workflow GitHub ; peut aussi être lancé à la main avant « gradle assembleDebug ».
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
GAME="$(cd "$HERE/.." && pwd)"
NODE_MOBILE_VERSION="${NODE_MOBILE_VERSION:-18.20.4}"

# ---- 1. Node.js pour Android -------------------------------------------------------------
if [ ! -f "$HERE/libnode/bin/arm64-v8a/libnode.so" ]; then
  TMP="$(mktemp -d)"
  (cd "$TMP" && npm pack "nodejs-mobile-react-native@${NODE_MOBILE_VERSION}" --silent >/dev/null)
  mkdir -p "$HERE/libnode"
  tar -xzf "$TMP"/nodejs-mobile-react-native-*.tgz -C "$TMP" \
    package/android/libnode/include/node package/android/libnode/bin
  cp -r "$TMP/package/android/libnode/include" "$TMP/package/android/libnode/bin" "$HERE/libnode/"
  rm -rf "$TMP"
fi
ls -la "$HERE"/libnode/bin/*/libnode.so

# ---- 2. Le jeu --------------------------------------------------------------------------
cd "$GAME"
npm ci --omit=dev --no-audit --no-fund
mkdir -p "$HERE/app/src/main/assets"
rm -f "$HERE/app/src/main/assets/popparty.zip"
python3 - "$GAME" "$HERE/app/src/main/assets/popparty.zip" <<'PY'
import os, sys, zipfile
game, out = sys.argv[1], sys.argv[2]
keep = ['server', 'public', 'node_modules', 'package.json']
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for top in keep:
        p = os.path.join(game, top)
        if os.path.isfile(p):
            z.write(p, top)
            continue
        for root, _dirs, files in os.walk(p):
            for f in files:
                full = os.path.join(root, f)
                z.write(full, os.path.relpath(full, game))
print('popparty.zip :', round(os.path.getsize(out) / 1024), 'Ko')
PY
