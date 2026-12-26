#!/usr/bin/env bash
set -euo pipefail
bash tools/build-frame-stability-151.sh
node tools/frame-launch-152.cjs frame-preview-output
