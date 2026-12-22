#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
dest="$PWD/手绘古代小城.app/Contents"
scratch=$(mktemp -d)
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$dest/MacOS" "$dest/Resources/game"
cp macos/Info.plist "$dest/"
master=macos/Town.icon/Assets/town.png
sips -s format png -z 64 64 "$master" --out assets/town-icon.png >/dev/null
cp -R assets LICENSE index.html town.css town.js "$dest/Resources/game/"

# Supply the native tile to modern macOS and a full ICNS for older Macs.
if xcrun --find ictool >/dev/null 2>&1; then
    xcrun actool macos/Town.icon --compile "$scratch" --app-icon Town \
        --platform macosx --target-device mac --minimum-deployment-target 13.0 \
        --standalone-icon-behavior all --output-partial-info-plist "$scratch/icons.plist" \
        --output-format human-readable-text --warnings --errors
    cp "$scratch/Assets.car" "$scratch/Town.icns" "$dest/Resources/"
    plutil -insert CFBundleIconName -string Town "$dest/Info.plist"
else
    # Command Line Tools without Icon Composer can still build the game.
    mkdir "$scratch/Town.iconset"
    for size in 16 32 128 256 512; do
        sips -s format png -z "$size" "$size" "$master" --out "$scratch/Town.iconset/icon_${size}x${size}.png" >/dev/null
        sips -s format png -z "$((size * 2))" "$((size * 2))" "$master" --out "$scratch/Town.iconset/icon_${size}x${size}@2x.png" >/dev/null
    done
    iconutil -c icns "$scratch/Town.iconset" -o "$dest/Resources/Town.icns"
    rm -f "$dest/Resources/Assets.car"
fi
xcrun clang -fobjc-arc -O2 -arch arm64 -arch x86_64 -mmacosx-version-min=13.0 macos/Game.m -framework Cocoa -framework WebKit -o "$dest/MacOS/BianheTown"
codesign --force --sign - "${dest%/Contents}"
codesign --verify --strict "${dest%/Contents}"
touch "${dest%/Contents}"
