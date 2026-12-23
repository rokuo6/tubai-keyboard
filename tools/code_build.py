"""五笔 86、笔画码表 → web/data/wb.txt、sk.txt。只留自家中文词库里有的字和词。
用法：python3 -I code_build.py wubi86.dict.yaml stroke.dict.yaml web/data
每行：码<TAB>字词 字词 …（常用的在前）"""
import sys, re, collections
wbf, skf, W = sys.argv[1:4]
zc = {}; words = {}
for l in open(f'{W}/zh.txt', encoding='utf-8'):
    k, v = l.rstrip('\n').split('\t')
    for x in v.split(' '):
        m = re.match(r'(\D[^0-9a-z]*)([0-9a-z]+)$', x)
        if not m: continue
        d = zc if len(m[1]) == 1 else words; d[m[1]] = min(d.get(m[1], 1e9), int(m[2], 36))
def rows(f):
    on = False
    for l in open(f, encoding='utf-8'):
        l = l.rstrip('\n')
        if l == '...': on = True; continue
        if on and l and l[0] != '#': yield l.split('\t')
T = collections.defaultdict(dict); full = {}; stem = {}; tw = {}
for r in rows(wbf):
    t, c = r[0], r[1]; w = float(r[2]) if len(r) > 2 and r[2] else 0
    if len(t) == 1:
        if t not in zc: continue
        T[c][t] = max(T[c].get(t, 0), w)
        if len(c) > len(full.get(t, '')): full[t] = c
        if len(r) > 3 and r[3]: stem[t] = r[3]
    elif t in words: tw.setdefault(t, set()).add(c)
g = lambda ch, n: (stem.get(ch) or full.get(ch, '') if n > 1 or True else '')[:n]
def make(t):
    if any(ch not in full for ch in t): return ''
    f = [stem[ch] if ch in stem and len(full[ch]) < 2 else full[ch] for ch in t]
    c = f[0][:2] + f[1][:2] if len(t) == 2 else f[0][0] + f[1][0] + f[2][:2] if len(t) == 3 else f[0][0] + f[1][0] + f[2][0] + f[-1][0]
    return c
ok = bad = 0; ex = []
for t, cs in tw.items():
    m = make(t)
    if m in cs: ok += 1
    else: bad += 1; ex.append((t, m, sorted(cs)))
print('自己拼的词组码和原表一致', ok, '不一致', bad, ex[:12])
n = 0; W0 = {}
for t, c in words.items():
    cs = tw.get(t) or {make(t)}
    for x in cs:
        if len(x) >= 3: W0.setdefault(x, []).append(t); n += 1
print('词组', n, '其中自己补的', sum(1 for t in words if t not in tw and make(t)), '字', len(full), '/', len(zc))
# 同码排序：字按原表的权重；词按自家词频。字词混排时把词频换成名次来比
rk = {c: i for i, c in enumerate(sorted(zc, key=zc.get))}
out = []
for c in sorted(set(T) | set(W0)):
    ch = sorted(T[c], key=lambda t: -T[c][t]) if c in T else []
    ws = sorted(W0.get(c, []), key=words.get)
    l = []; i = j = 0
    while i < len(ch) or j < len(ws):
        # 常用字(前 1500)放词前面，生僻字放词后面
        if j >= len(ws) or i < len(ch) and (rk[ch[i]] < 1500 or rk[ch[i]] < 3500 and words[ws[j]] > 700): l.append(ch[i]); i += 1
        else: l.append(ws[j]); j += 1
    out.append(c + '\t' + ' '.join(l))
open(f'{W}/wb.txt', 'w', encoding='utf-8').write('\n'.join(out))
S = collections.defaultdict(list)
for r in rows(skf):
    if len(r) > 1 and r[0] in zc and re.fullmatch('[hspnz]+', r[1]): S[r[1]].append(r[0])
o2 = [c + '\t' + ' '.join(sorted(set(v), key=zc.get)) for c, v in sorted(S.items())]
open(f'{W}/sk.txt', 'w', encoding='utf-8').write('\n'.join(o2))
print('五笔', len(out), '码', sum(len(x.encode()) for x in out) // 1024, 'KB；笔画', len(o2), '码', sum(len(x.encode()) for x in o2) // 1024, 'KB', '笔画没有的字', sum(1 for c in zc if c not in {x for v in S.values() for x in v}))
print([ (c, ' '.join(sorted(T[c],key=lambda t:-T[c][t]))) for c in 'gwartkh'])
