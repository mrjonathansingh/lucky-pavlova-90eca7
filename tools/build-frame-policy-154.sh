#!/usr/bin/env bash
set -euo pipefail
bash tools/build-frame-push-153.sh
node tools/frame-policy-154.cjs frame-preview-output
