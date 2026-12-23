#!/bin/bash
# 打包兔白：bash build.sh（先跑 mkdata.py）。用 mingw-w64
set -e; cd "$(dirname "$0")"
python3 - <<'P'
from PIL import Image
S={};c=None
for l in open('sprite.txt',encoding='utf8').read().split('\n'):
    if l[:1]=='@':c=S[l[1:]]=[]
    elif l and l[0]!='#':c.append(l)
P=dict(k=(74,48,52,255),w=(255,)*4,h=(255,)*4,s=(230,223,227,255),p=(248,185,193,255),r=(217,51,47,255),R=(168,31,36,255),e=(208,42,42,255),g=(141,127,136,255))
g=Image.new('RGBA',(26,26))
for y,l in enumerate(S['head']):
    for x,ch in enumerate(l):
        if ch in P:g.putpixel((x+1,y),P[ch])
g.resize((260,260),0).resize((256,256),0).save('rabbit.ico',sizes=[(16,16),(24,24),(32,32),(48,48),(64,64),(256,256)])
P
X=x86_64-w64-mingw32; $X-windres app.rc -O coff -o app.res
$X-g++ -std=c++17 -O2 -s -mwindows -static -o TubaiPet.exe main.cpp app.res -lgdiplus -lgdi32 -luser32 -lole32 -loleaut32 -lshell32 -lwinhttp -limm32 -ladvapi32 -luuid -lsapi 2>&1
rm -f app.res; ls -la TubaiPet.exe
