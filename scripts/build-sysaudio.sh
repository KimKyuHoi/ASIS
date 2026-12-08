#!/usr/bin/env bash
set -euo pipefail

# ASIS 시스템 오디오 캡처 헬퍼(asis-sysaudio, Swift + ScreenCaptureKit) 유니버설 바이너리 빌드.
# build-clickmon.sh 와 같은 패턴 — 사용자 머신에 Xcode/swiftc 가 없어도 되도록 빌드 시
# 컴파일해 앱 번들(extraResources)에 포함한다. ScreenCaptureKit·AVFoundation 은 시스템 프레임워크.

SRC="resources/video/asis-sysaudio.swift"
OUT_DIR="resources/bin"
OUT="$OUT_DIR/asis-sysaudio"
MIN=13.0  # package.json build.mac.minimumSystemVersion 과 일치 (SCStreamConfiguration.capturesAudio 도 13.0+)

mkdir -p "$OUT_DIR"

FRAMEWORKS=(-framework ScreenCaptureKit -framework AVFoundation -framework CoreMedia)

swiftc -O -target "arm64-apple-macos$MIN" -o "$OUT_DIR/asis-sysaudio-arm64" \
  "$SRC" "${FRAMEWORKS[@]}"
swiftc -O -target "x86_64-apple-macos$MIN" -o "$OUT_DIR/asis-sysaudio-x64" \
  "$SRC" "${FRAMEWORKS[@]}"

lipo -create -output "$OUT" "$OUT_DIR/asis-sysaudio-arm64" "$OUT_DIR/asis-sysaudio-x64"
rm -f "$OUT_DIR/asis-sysaudio-arm64" "$OUT_DIR/asis-sysaudio-x64"

echo "built: $OUT"
lipo -info "$OUT"
