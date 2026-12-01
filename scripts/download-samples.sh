#!/usr/bin/env bash
# Download verified MOV test samples. Run from anywhere: bash scripts/download-samples.sh
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$PWD"
mkdir -p test-resources/h264 test-resources/hevc test-resources/prores

BASE="https://assets.testfiles.dev/video"
declare -A FILES=(
  [sample-3s]="122829"
  [silent-3s]="81817"
  [tiny-320p]="57490"
)

echo "=== A. H.264 MOV (native path) ==="
for name in "${!FILES[@]}"; do
  out="test-resources/h264/$name.mov"
  echo "-- $name.mov (expect ${FILES[$name]} bytes)"
  curl -fL --retry 2 --max-time 60 -o "$out" "$BASE/$name.mov"
  actual=$(wc -c < "$out")
  if [ "$actual" != "${FILES[$name]}" ]; then
    echo "   !! size mismatch: got $actual, expected ${FILES[$name]}" >&2
  else
    echo "   ok ($actual bytes)"
  fi
done

echo
echo "=== B. HEVC / ProRes (ffmpeg.wasm fallback path) ==="
cat <<'EOF'
  未自动下载（体积大 / 需要 gh 或手动挑选）。手动获取方式：
  - HEVC : 浏览器打开 https://github.com/L0stInFades/layered-motion/releases/tag/v0.1.0
           下载 source-recordings-*.tar.gz，解包后把 .mov 放进 test-resources/hevc/
  - ProRes: 打开 https://media.xiph.org/AV2-Candidate-Test-Media/ 挑一个 *_ProResHQ.mov
           放进 test-resources/prores/
EOF

echo
echo "=== 校验 sample-3s SHA-256 ==="
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum test-resources/h264/sample-3s.mov
else
  echo "sha256sum not available; size check above is the fallback."
fi
echo "Done."