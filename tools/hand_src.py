"""把四份开源笔画数据读成同一种格式：{字: [[笔1的点...],[笔2...]]}，坐标 0-255，y 向下。
用法：python3 -I hand_src.py 下载目录 输出目录
 kvg    KanjiVG（CC BY-SA 3.0）    日文汉字、假名、字母、数字
 mmah   Make Me a Hanzi（Arphic PL） 简体、繁体
 tja    Tegaki handwriting-ja（LGPL） 真人手写日文
 tzh    Tegaki handwriting-zh_CN（LGPL）真人手写简体"""
import sys, re, json, gzip, math, html
src, out = sys.argv[1], sys.argv[2]
NUM = re.compile(r'[MmCcSsLlZz]|-?(?:\d+\.\d*|\.\d+|\d+)(?:e-?\d+)?')


def path(d):
    t = NUM.findall(d); i = 0; x = y = 0; cx = cy = None; pts = []; cmd = ''
    def n():
        nonlocal i
        v = float(t[i]); i += 1; return v
    while i < len(t):
        if t[i].isalpha():
            cmd = t[i]; i += 1
            if cmd in 'Zz': continue
        if cmd in 'Mm':
            a, b = n(), n(); x, y = (a, b) if cmd == 'M' or not pts else (x + a, y + b); pts.append((x, y)); cx = None; cmd = 'L' if cmd == 'M' else 'l'
        elif cmd in 'Ll':
            a, b = n(), n(); x, y = (a, b) if cmd == 'L' else (x + a, y + b); pts.append((x, y)); cx = None
        else:
            r = cmd.islower(); ox, oy = (x, y) if r else (0, 0)
            if cmd in 'Cc': x1, y1 = ox + n(), oy + n()
            else: x1, y1 = (2 * x - cx, 2 * y - cy) if cx is not None else (x, y)
            x2, y2, x3, y3 = ox + n(), oy + n(), ox + n(), oy + n()
            for k in range(1, 9):
                u = k / 8; v = 1 - u
                pts.append((v**3 * x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u**3 * x3, v**3 * y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u**3 * y3))
            x, y, cx, cy = x3, y3, x2, y2
    return pts


def rdp(p, e):
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy); m = 0; k = 0
    for i in range(1, len(p) - 1):
        d = abs((p[i][0] - ax) * dy - (p[i][1] - ay) * dx) / L if L > 1e-6 else math.hypot(p[i][0] - ax, p[i][1] - ay)
        if d > m: m, k = d, i
    return rdp(p[:k + 1], e)[:-1] + rdp(p[k:], e) if m > e else [p[0], p[-1]]


def norm(st):
    """等比缩放到 0-255，居中"""
    st = [s for s in st if s]
    xs = [p[0] for s in st for p in s]; ys = [p[1] for s in st for p in s]
    w, h = max(xs) - min(xs), max(ys) - min(ys); k = 255 / max(w, h, 1e-6); ox = (255 - w * k) / 2 - min(xs) * k; oy = (255 - h * k) / 2 - min(ys) * k
    return [[[round(a), round(b)] for a, b in rdp([(p[0] * k + ox, p[1] * k + oy) for p in s], 6)] for s in st]


def save(name, d):
    json.dump(d, open(f'{out}/{name}.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(name, len(d), '字')


d = {}
x = gzip.open(f'{src}/kvg.xml.gz', 'rt', encoding='utf-8').read()
for m in re.finditer(r'<kanji id="kvg:kanji_([0-9a-f]+)">(.*?)</kanji>', x, re.S):
    st = [path(q) for q in re.findall(r'<path [^>]*?\bd="([^"]+)"', m[2])]
    if st: d[chr(int(m[1], 16))] = norm(st)
save('kvg', d)
d = {}
for l in open(f'{src}/skishore_makemeahanzi_master_graphics.txt', encoding='utf-8'):
    o = json.loads(l); d[o['character']] = norm([[(a, 900 - b) for a, b in s] for s in o['medians']])
save('mmah', d)
for n, f in (('tja', 'handwriting-ja.xml'), ('tzh', 'handwriting-zh_CN.xml')):
    d = {}; x = open(f'{src}/{f}', encoding='utf-8').read()
    for m in re.finditer(r'<character>(.*?)</character>', x, re.S):
        u = re.search(r'<utf8>(.*?)</utf8>', m[1]); st = [[(float(a), float(b)) for a, b in re.findall(r'<point x="([-\d.]+)" y="([-\d.]+)"', s)] for s in re.findall(r'<stroke>(.*?)</stroke>', m[1], re.S)]
        if u and any(st): d.setdefault(html.unescape(u[1]), norm(st))
    save(n, d)
