#!/bin/sh
# Xcode 27 leaves ibtoold and AssetCatalogAgent-AssetRuntime wedged on
# catalog FIFOs. killall matches the executable name exactly, so
# "AssetCatalogAgent" does not match "AssetCatalogAgent-AssetRuntime".
#
# Pass --derived to also delete this app's DerivedData. Do that between
# archive attempts, not from inside an actool compile that is still running.
set +e
for _ in 1 2 3; do
  killall -9 ibtoold >/dev/null 2>&1
  killall -9 AssetCatalogAgent >/dev/null 2>&1
  killall -9 AssetCatalogAgent-AssetRuntime >/dev/null 2>&1
  killall -9 AssetCatalogSimulatorAgent >/dev/null 2>&1
  pkill -9 -f 'AssetCatalogAgent' >/dev/null 2>&1
  pkill -9 -f '/usr/bin/ibtoold' >/dev/null 2>&1
  pkill -9 -f '/Contents/Developer/usr/bin/actool' >/dev/null 2>&1
  sleep 0.2
done
if [ -n "${TMPDIR:-}" ]; then
  find "$TMPDIR" -maxdepth 1 \( -name 'ibtoold-*' -o -name 'ib*-IBTOOLD-*' \) -exec rm -rf {} + >/dev/null 2>&1
fi
if [ "${1:-}" = "--derived" ]; then
  rm -rf "$HOME/Library/Developer/Xcode/DerivedData"/LDCTools-*
fi
left=$(ps -axo comm= | grep -c -E 'ibtoold|AssetCatalogAgent' || true)
echo "asset catalog agents remaining: ${left}"
exit 0
