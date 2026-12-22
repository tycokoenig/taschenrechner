#!/bin/bash
# Baut Taschenrechner.app (Apple-Chip und Intel), testet sie und packt sie als Zip. Aufruf aus dem Hauptordner: bash mac/build.sh
set -euo pipefail
VER=$(sed -n "s/.*'rechner-v\([0-9]*\)'.*/\1/p" sw.js)
B=build; APP="$B/Taschenrechner.app"
rm -rf "$B"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources/www" "$B/icon.iconset" "$B/test"

# Programm für beide Mac-Arten, parallel
swiftc -O -target arm64-apple-macos12.0 mac/main.swift -o "$B/arm" & P1=$!
swiftc -O -target x86_64-apple-macos12.0 mac/main.swift -o "$B/intel" & P2=$!
swiftc mac/icon.swift -o "$B/icon" & P3=$!
wait $P1; wait $P2; wait $P3
lipo -create "$B/arm" "$B/intel" -output "$APP/Contents/MacOS/Taschenrechner"

# Oberfläche und Symbol
cp index.html style.css desk.css desk.js app.js casino.js skins.js sound.js manifest.webmanifest "$APP/Contents/Resources/www/"
cp -R icons "$APP/Contents/Resources/www/"
"$B/icon" icons/icon-512.png "$B/icon.iconset"
iconutil -c icns "$B/icon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
cat > "$APP/Contents/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Taschenrechner</string>
  <key>CFBundleDisplayName</key><string>Taschenrechner Casino</string>
  <key>CFBundleIdentifier</key><string>io.github.taschenrechner.casino</string>
  <key>CFBundleExecutable</key><string>Taschenrechner</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VER</string>
  <key>CFBundleVersion</key><string>$VER</string>
  <key>CFBundleDevelopmentRegion</key><string>de</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.utilities</string>
  <key>NSHighResolutionCapable</key><true/>
</dict></plist>
EOF
plutil -lint "$APP/Contents/Info.plist"
codesign --force --sign - "$APP"
codesign --verify --strict --verbose=2 "$APP"
lipo -archs "$APP/Contents/MacOS/Taschenrechner"

# Selbsttest: zweimal starten, der zweite Start muss die Münzen vom ersten noch haben
"$APP/Contents/MacOS/Taschenrechner" --selftest "$B/test" | tee "$B/test/lauf1.txt"
"$APP/Contents/MacOS/Taschenrechner" --selftest "$B/test" | tee "$B/test/lauf2.txt"
for f in lauf1 lauf2; do
  grep -q '"val":"48"' "$B/test/$f.txt"; grep -q '"fields":157' "$B/test/$f.txt"; grep -q '"skins":29' "$B/test/$f.txt"
  grep -q '"spun":true' "$B/test/$f.txt"; grep -q 'clip=48 hebel=81 pin=ok' "$B/test/$f.txt"; grep -q '"wide":true' "$B/test/$f.txt"
done
grep -q '"before":0,' "$B/test/lauf1.txt"
grep -q '"before":5,' "$B/test/lauf2.txt"
echo "SELBSTTEST OK, Version $VER"
ditto -c -k --keepParent "$APP" "$B/Taschenrechner-Mac.zip"
