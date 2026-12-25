#!/bin/bash
# 打安装包。用法：bash build.sh <R8 的 jar> <安卓 15 的 android-all.jar，编代码用> <安卓 13 的，编资源用> <签名文件> <输出.apk> [素材目录]
# 环境变量：VERSION_CODE、VERSION_NAME、DEBUG=1
# 需要 javac、aapt2、zipalign、apksigner。签名密码从环境变量 TUBAI_KS 取
set -euo pipefail
R8=$1; LIB=$2; RES=$3; KS=$4; OUT=$5; WEB=${6:-$(dirname "$0")/../web}
WEB=$(cd "$WEB" && pwd); cd "$(dirname "$0")"; B=$(mktemp -d "${TMPDIR:-/tmp}/tubai-build.XXXXXX")
unset JAVA_TOOL_OPTIONS _JAVA_OPTIONS
VC=${VERSION_CODE:-6}; VN=${VERSION_NAME:-1.5}  # 现在是 1.5。出新版时两个都要加
aapt2 compile --dir res -o "$B/res.zip"
mkdir -p "$B/assets/web" "$B/gen" "$B/cls" "$B/dex"
cp -rl "$WEB/." "$B/assets/web/" 2>/dev/null || cp -r "$WEB/." "$B/assets/web/"
# 网页版不带这两个文件，安装包里插进去：native.js 最先，ime.js 在 tour.js 前面
rm -f "$B/assets/web/index.html" "$B/assets/web/data/en2ja.txt"
sed -e 's#<script src="store.js"></script>#<script src="native.js"></script>\n&#' -e 's#<script src="tour.js"></script>#<script src="ime.js"></script>\n&#' -e '/claude:search/d' "$WEB/index.html" > "$B/assets/web/index.html"
[ -z "${DEBUG:-}" ] || [ "$DEBUG" = voice ] || rm -f "$B"/assets/web/voice/*.mp3   # DEBUG=1：能连进去调试、不带录音，只用来测试；DEBUG=voice 带录音
aapt2 link ${DEBUG:+--debug-mode} -I "$RES" --manifest AndroidManifest.xml -A "$B/assets" --java "$B/gen" -o "$B/base.apk" -0 mp3 -0 webp \
  --min-sdk-version 26 --target-sdk-version 34 --version-code "$VC" --version-name "$VN" "$B/res.zip"
javac -nowarn -source 8 -target 8 -encoding UTF-8 -classpath "$LIB" -d "$B/cls" $(find src "$B/gen" -name '*.java') 2>&1 | grep -v "^warning: \[options\]\|^Note:\|warnings\?$" || true
java -cp "$R8" com.android.tools.r8.D8 --release --min-api 26 --lib "$LIB" --lib "$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")" --output "$B/dex" $(find "$B/cls" -name '*.class')
(cd "$B/dex" && zip -q -X "$B/base.apk" classes.dex)
zipalign -f -p 4 "$B/base.apk" "$B/al.apk"
apksigner sign --ks "$KS" --ks-pass env:TUBAI_KS --ks-key-alias tubai --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --out "$OUT" "$B/al.apk"
apksigner verify --min-sdk-version 26 "$OUT" && ls -la "$OUT"
case "$B" in */tubai-build.??????) rm -r "$B";; esac
