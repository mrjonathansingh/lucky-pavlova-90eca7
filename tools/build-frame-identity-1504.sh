#!/usr/bin/env bash
set -euo pipefail
bash tools/build-frame-original-launch.sh
node tools/frame-identity-1504.cjs frame-preview-output
