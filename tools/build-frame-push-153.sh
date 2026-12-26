#!/usr/bin/env bash
set -euo pipefail
bash tools/build-frame-launch-152.sh
node tools/frame-push-153.cjs frame-preview-output
