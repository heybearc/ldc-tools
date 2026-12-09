#!/bin/sh
# Xcode 27 leaves ibtoold and AssetCatalogAgent wedged on catalog FIFOs.
# The next archive then fails inside CompileAssetCatalogVariant, often
# because assetcatalog_dependencies_thinned cannot be opened.
#
# Pass --derived to also delete this app's DerivedData. Do that between
# archive attempts, not from inside an actool compile that is still running.
set +e
killall -9 ibtoold AssetCatalogAgent AssetCatalogSimulatorAgent >/dev/null 2>&1
pkill -9 -f '/Contents/Developer/usr/bin/actool' >/dev/null 2>&1
if [ -n "${TMPDIR:-}" ]; then
  find "$TMPDIR" -maxdepth 1 \( -name 'ibtoold-*' -o -name 'ib*-IBTOOLD-*' \) -exec rm -rf {} + >/dev/null 2>&1
fi
if [ "${1:-}" = "--derived" ]; then
  rm -rf "$HOME/Library/Developer/Xcode/DerivedData"/LDCTools-*
fi
exit 0
