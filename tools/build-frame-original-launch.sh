#!/usr/bin/env bash
set -euo pipefail
# This is a separate original-art candidate. Do not execute or weaken the
# historical locked wallpaper recipe; its checkpoints remain reproducible.
rm -rf -- frame-preview-output
node tools/frame-original-artwork-1503.cjs stage frame-preview-output
node tools/build-original-worlds.cjs frame-preview-output
node tools/build-frame-independent-search.cjs frame-preview-output
node tools/build-frame-independent-schedule.cjs frame-preview-output
node tools/build-frame-season-links.cjs frame-preview-output
node tools/build-frame-146.cjs frame-preview-output
node tools/build-frame-147.cjs frame-preview-output
node tools/frame-original-artwork-1503.cjs finalize frame-preview-output
