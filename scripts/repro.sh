#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [[ "${1:-}" == --help || "${1:-}" == -h ]]; then
  echo "Usage: ./scripts/repro.sh [--device UDID] [--fixed] [--gap-only] or --build-only"
  exit 0
fi

pnpm install --frozen-lockfile
if [ ! -f ios/Podfile ]; then
  pnpm exec expo prebuild --platform ios --no-install
fi
(cd ios && pod install)
CI=1 NODE_BINARY="$(command -v node)" RCT_NO_LAUNCH_PACKAGER=1 xcodebuild \
  -workspace ios/LinkingRace.xcworkspace -scheme LinkingRace -configuration Release \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build \
  ARCHS="$(uname -m)" ONLY_ACTIVE_ARCH=YES -jobs 4 CODE_SIGNING_ALLOWED=NO -quiet
if [[ "${1:-}" != --build-only ]]; then
  python3 scripts/repro-device.py "$@"
fi
