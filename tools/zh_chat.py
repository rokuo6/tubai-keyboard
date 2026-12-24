"""把 zh_chat.txt（聊天的话）和 zh_life.txt（生活、网络用词）并进 zh.txt。只会把代价调低，重复运行结果一样。
再另存一份 zhq.txt，打首字母时加分用：第一行聊天 A，第二行聊天 B，第三行生活 A、B。"""
import re,sys,os
from pypinyin import lazy_pinyin
H=os.path.dirname(os.path.abspath(__file__));F=H+'/../web/data/zh.txt';D='0123456789abcdefghijklmnopqrstuvwxyz'
def t36(n):
    s=''
    while n: s=D[n%36]+s;n//=36
    return s or '0'
FIX={'睡不着':'shui bu zhao','我睡不着':'wo shui bu zhao','调休':'tiao xiu','朝九晚五':'zhao jiu wan wu'} # pypinyin 读错的
d={}
for l in open(F,encoding='utf-8'):
    k,v=l.rstrip('\n').split('\t'); d[k]={}
    for x in v.split(' '):
        m=re.match(r'(\D[^0-9a-z]*)([0-9a-z]+)$',x); d[k][m[1]]=int(m[2],36)
KEEP={w for l in open(H+'/zh_life.txt',encoding='utf-8') if l[0]=='=' for w in l.split()[1:]}
seen={};new=low=0
def put(s,c):
    global new,low
    p=FIX[s].split() if s in FIX else [y.replace('ü','v') for y in lazy_pinyin(s,v_to_u=False)]; k="'".join(p)
    assert len(p)==len(s) and re.fullmatch("[a-z']+",k),(s,k)
    o=d.setdefault(k,{})
    if s not in o: new+=1
    elif o[s]>c: low+=1
    c=max([c]+[o[x]+8 for x in o if x in KEEP and s not in KEEP]) if s not in o or o[s]>c else o[s]
    o[s]=min(o.get(s,9999),c)
    if len(sys.argv)>1: print(s,k)
def rows(f):
    for l in open(H+'/'+f,encoding='utf-8'):
        if l[0] in '#=' or not l.strip(): continue
        t,*w=l.split()
        for s in w: yield t,s
for t,s in rows('zh_chat.txt'):
    if s in seen: continue
    seen[s]=t; put(s,{'A':330,'B':370,'C':400}[t]+max(0,len(s)-2)*24)
# 单个字的先后已经排好了，这里只管词
for t,s in rows('zh_life.txt'):
    if s in seen or len(s)<2: continue
    seen[s]='L'; put(s,{'A':370,'B':420,'C':470}[t]+max(0,len(s)-2)*24)
# 清华开放中文词库（THUOCL）里的成语、食物等，只补本来没有的
if os.path.exists(H+'/zh_thu.txt'):
    all_={w for v in d.values() for w in v}
    for t,s in rows('zh_thu.txt'):
        if s not in all_ and s not in seen: put(s,{'C':540,'D':620}[t]+max(0,len(s)-2)*12)
open(F,'w',encoding='utf-8').write('\n'.join(k+'\t'+' '.join(s+t36(c) for s,c in sorted(d[k].items(),key=lambda x:x[1])) for k in sorted(d)))
open(H+'/../web/data/zhq.txt','w',encoding='utf-8').write('\n'.join(' '.join(w for w,x in seen.items() if x==t) for t in 'ABL'))
print('新加',new,'提前',low)
