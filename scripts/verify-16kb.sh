#!/usr/bin/env bash
# Porte 3 : alignement 16 Ko des bibliothèques natives Android.
# Usage : verify-16kb.sh <fichier.apk|aab|dossier .so>
set -euo pipefail
CIBLE="${1:?Donne un APK, un AAB ou un dossier de .so}"
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
if [ -d "$CIBLE" ]; then cp -r "$CIBLE"/. "$TMP"/;
else (cd "$TMP" && unzip -q -o "$OLDPWD/$CIBLE" 'lib/*' 2>/dev/null || unzip -q -o "$CIBLE" 'lib/*'); fi
ECHEC=0
while IFS= read -r -d '' so; do
  # Segment LOAD : alignement lu par readelf, doit être >= 0x4000 (16 Ko)
  ALIGN=$(readelf -lW "$so" 2>/dev/null | awk '$1=="LOAD"{print $NF}' | sort -u | head -1)
  echo "$so alignement=$ALIGN"
  case "$ALIGN" in 0x4000|0x8000|0x10000) ;; *) echo "  REFUSÉ : pas aligné 16 Ko"; ECHEC=1;; esac
done < <(find "$TMP" -name '*.so' -print0)
[ "$ECHEC" = 0 ] && echo "16 Ko OK" || { echo "16 Ko ÉCHEC"; exit 1; }
