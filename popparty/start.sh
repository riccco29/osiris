#!/bin/bash
# Double-clic sur Mac : installe si besoin, démarre le serveur et ouvre l'écran TV.
cd "$(dirname "$0")"
command -v node >/dev/null || { echo "Node.js est requis : https://nodejs.org"; read -n1 -p "Appuie sur une touche"; exit 1; }
[ -d node_modules ] || npm install --omit=dev --no-audit --no-fund
OPEN_TV=1 node server/index.js
