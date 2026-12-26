#!/usr/bin/env bash
set -euo pipefail
# Separate, non-release candidate. Exactly the same 150.4 snapshot/artwork.
bash tools/build-frame-identity-1504.sh
node tools/frame-stability-151.cjs frame-preview-output
