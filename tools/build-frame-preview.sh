#!/usr/bin/env bash
set -euo pipefail
mkdir -p frame-preview-output
cp index.html manifest.webmanifest sw.js frame-preview-output/
cp -R assets frame-preview-output/
cp ./*.png frame-preview-output/
# Recover the exact original Discover wallpaper referenced by FRAME 138.
# Do not serve a blank or corrupt image if the source is unavailable.
target=frame-preview-output/assets/frame-shadow-discover.jpg
curl --fail --location --retry 2 --max-time 35 --silent --show-error 'https://cdn.wallpapersafari.com/66/76/EDKMoQ.jpg' --output "$target"
node -e 'const b=require("node:fs").readFileSync(process.argv[1]);if(b.length<100000||b[0]!==255||b[1]!==216||b[b.length-2]!==255||b[b.length-1]!==217)throw Error("Invalid original Shadow JPEG");console.log("Original Shadow Discover JPEG:",b.length,"bytes")' "$target"

# Isolated Cursed Realm visual candidate, not part of the original Shadow recovery.
bash tools/build-cursed-preview.sh

# Fail closed if a frozen Cursed Realm image changes in the build output.
node tools/check-cursed-realm-art.cjs frame-preview-output/assets

# Hidden Village preview only; preserve prior artwork checks above.
bash tools/build-hidden-village-preview.sh

# Standalone Hidden Village lighting variants from verified local art.
node tools/build-village-lighting.cjs frame-preview-output/assets

# Apply original artwork exclusively to the generated, isolated FRAME 145 preview.
node tools/build-original-worlds.cjs frame-preview-output

# Separate integration branch: apply the independent typed search adapter after artwork build.
node tools/build-frame-independent-search.cjs frame-preview-output

# Optional independent schedule; generated preview only, with original schedule retained.
node tools/build-frame-independent-schedule.cjs frame-preview-output

# Isolated confirmed season links and in-app TVmaze alert experiment.
node tools/build-frame-season-links.cjs frame-preview-output

# FRAME 146: source-only adapter over generated preview; original controllers preserved.
node tools/build-frame-146.cjs frame-preview-output

# FRAME 147: isolated cloud sync preview; cloud disabled until provider connection is verified.
node tools/build-frame-147.cjs frame-preview-output
