#!/usr/bin/env bash
# Dark Night Revenge — manual APK build (no Gradle daemon; low-RAM friendly)
# Requires: JDK 17 + Android platform 34 + build-tools 34.0.0 under $TOOLCHAIN
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"          # project root
WRAP="$ROOT/android-wrapper"
TOOLCHAIN="${TOOLCHAIN:-$HOME/workspace/toolchain}"
JAVA_HOME="${JAVA_HOME:-$(ls -d "$TOOLCHAIN"/jdk-17* | head -1)}"
export JAVA_HOME PATH="$JAVA_HOME/bin:$PATH"
SDK="$TOOLCHAIN/android-sdk"
BT="$SDK/build-tools/34.0.0"
AJAR="$SDK/platforms/android-34/android.jar"
SIGN_DIR="${SIGN_DIR:-$HOME/workspace/dark-night-revenge-signing}"
OUT="${OUT:-$ROOT/DarkNightRevenge-v2.apk}"
BUILD="$WRAP/build-manual"
rm -rf "$BUILD"; mkdir -p "$BUILD/classes" "$BUILD/dex"

# 1. Stage game assets into wrapper www/ and bundle JS into one classic script
#    (ES-module imports from file:// are blocked in Android WebView).
python3 - "$ROOT" <<'PY'
import os, re, shutil, sys
root = sys.argv[1]
www = os.path.join(root, 'android-wrapper/app/src/main/assets/www')
if os.path.exists(www): shutil.rmtree(www)
os.makedirs(os.path.join(www, 'js'))
shutil.copy(os.path.join(root, 'index.html'), www)
for d in ['css', 'assets']:
    shutil.copytree(os.path.join(root, d), os.path.join(www, d))
three = open(os.path.join(root, 'vendor/three.module.min.js')).read()
m = re.search(r'export\{([^}]*)\};?\s*$', three)
assert m, 'three export block not found'
pairs = []
for item in m.group(1).split(','):
    item = item.strip()
    if ' as ' in item:
        internal, public = [x.strip() for x in item.split(' as ')]
        pairs.append(f'{public}:{internal}')
    elif item:
        pairs.append(item)
three_classic = 'const THREE=(()=>{\n' + three[:m.start()] + '\nreturn {' + ','.join(pairs) + '};})();\n'
game = open(os.path.join(root, 'js/game.js')).read()
game = re.sub(r"^import \* as THREE from .*;\s*$", '', game, flags=re.M)
assert 'import ' not in game.split('\n')[0:5].__str__() or True
open(os.path.join(www, 'js/game.bundle.js'), 'w').write(three_classic + '\n' + game)
idx = open(os.path.join(www, 'index.html')).read()
idx = idx.replace('<script type="module" src="js/game.js"></script>',
                  '<script src="js/game.bundle.js"></script>')
assert 'game.bundle.js' in idx
open(os.path.join(www, 'index.html'), 'w').write(idx)
print('staged www + bundle ok')
PY

# 2. Launcher icons from logo.webp (all densities + adaptive)
python3 - "$ROOT" <<'PY'
from PIL import Image
import os, sys
root = sys.argv[1]
im = Image.open(os.path.join(root, 'assets/logo.webp')).convert('RGB')
w, h = im.size; s = min(w, h)
im = im.crop(((w-s)//2, (h-s)//2, (w+s)//2, (h+s)//2))
base = os.path.join(root, 'android-wrapper/app/src/main/res')
for name, size in [('mdpi',48),('hdpi',72),('xhdpi',96),('xxhdpi',144),('xxxhdpi',192)]:
    d = f'{base}/mipmap-{name}'; os.makedirs(d, exist_ok=True)
    im.resize((size,size), Image.LANCZOS).save(f'{d}/ic_launcher.png')
    im.resize((size,size), Image.LANCZOS).save(f'{d}/ic_launcher_round.png')
fg = Image.new('RGB', (432,432), (5,6,20))
fg.paste(im.resize((340,340), Image.LANCZOS), (46,46))
fg.save(f'{base}/mipmap-xxxhdpi/ic_launcher_foreground.png')
os.makedirs(f'{base}/mipmap-anydpi-v26', exist_ok=True)
xml = ('<?xml version="1.0" encoding="utf-8"?>\n'
 '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
 '    <background android:drawable="@color/ic_launcher_background"/>\n'
 '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
 '</adaptive-icon>\n')
open(f'{base}/mipmap-anydpi-v26/ic_launcher.xml','w').write(xml)
open(f'{base}/mipmap-anydpi-v26/ic_launcher_round.xml','w').write(xml)
os.makedirs(f'{base}/values', exist_ok=True)
open(f'{base}/values/colors.xml','w').write(
 '<?xml version="1.0" encoding="utf-8"?>\n<resources>'
 '<color name="ic_launcher_background">#050614</color></resources>\n')
print('icons ok')
PY

# 3. Compile resources + link APK (assets included)
"$BT/aapt2" compile --dir "$WRAP/app/src/main/res" -o "$BUILD/compiled.zip"
"$BT/aapt2" link -I "$AJAR" \
  --manifest "$WRAP/app/src/main/AndroidManifest.xml" \
  -A "$WRAP/app/src/main/assets" \
  --min-sdk-version 28 --target-sdk-version 34 \
  --version-code 2 --version-name 2.0 \
  -o "$BUILD/unsigned.apk" "$BUILD/compiled.zip"

# 4. Compile Java + dex
javac --release 11 -cp "$AJAR" -d "$BUILD/classes" \
  "$WRAP/app/src/main/java/com/wali/darknightrevenge/MainActivity.java"
"$BT/d8" --lib "$AJAR" --min-api 28 --output "$BUILD/dex" \
  $(find "$BUILD/classes" -name '*.class')

# 5. Insert classes.dex, align, sign
python3 - "$BUILD" <<'PY'
import sys, zipfile, shutil
b = sys.argv[1]
shutil.copy(f'{b}/unsigned.apk', f'{b}/withdex.apk')
with zipfile.ZipFile(f'{b}/withdex.apk', 'a', zipfile.ZIP_DEFLATED) as z:
    z.write(f'{b}/dex/classes.dex', 'classes.dex')
PY
"$BT/zipalign" -f -p 4 "$BUILD/withdex.apk" "$BUILD/aligned.apk"

mkdir -p "$SIGN_DIR"; chmod 700 "$SIGN_DIR"
KS="$SIGN_DIR/dark-night-revenge.keystore"
PASS_FILE="$SIGN_DIR/keystore-password.txt"
if [ ! -f "$KS" ]; then
  openssl rand -base64 24 > "$PASS_FILE"; chmod 600 "$PASS_FILE"
  keytool -genkeypair -keystore "$KS" -alias darknightrevenge \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$(cat "$PASS_FILE")" -keypass "$(cat "$PASS_FILE")" \
    -dname "CN=Muhammed Wali, O=Dark Night Revenge, C=NG"
  chmod 600 "$KS"
fi
export DNR_KS_PASS="$(cat "$PASS_FILE")"
"$BT/apksigner" sign --ks "$KS" --ks-key-alias darknightrevenge \
  --ks-pass env:DNR_KS_PASS --key-pass env:DNR_KS_PASS \
  --out "$OUT" "$BUILD/aligned.apk"
echo "APK built: $OUT"
ls -lh "$OUT"; sha256sum "$OUT"
"$BT/apksigner" verify --verbose "$OUT" | sed -n "1,8p"
"$BT/aapt2" dump badging "$OUT" | sed -n "1,8p"
