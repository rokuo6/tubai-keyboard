"""把 zh_chat.txt 里的话并进 zh.txt（只会把代价调低，重复运行结果一样），再把 A、B 两档另存成 zhq.txt，打首字母时加分用。"""
import re,sys,os
from pypinyin import lazy_pinyin
H=os.path.dirname(os.path.abspath(__file__));F=H+'/../web/data/zh.txt';D='0123456789abcdefghijklmnopqrstuvwxyz'
def t36(n):
    s=''
    while n: s=D[n%36]+s;n//=36
    return s or '0'
FIX={'睡不着':'shui bu zhao','我睡不着':'wo shui bu zhao'} # pypinyin 读错的
d={}
for l in open(F,encoding='utf-8'):
    k,v=l.rstrip('\n').split('\t'); d[k]={}
    for x in v.split(' '):
        m=re.match(r'(\D[^0-9a-z]*)([0-9a-z]+)$',x); d[k][m[1]]=int(m[2],36)
seen={};new=low=0
for l in open(H+'/zh_chat.txt',encoding='utf-8'):
    if l[0]=='#' or not l.strip(): continue
    t,*w=l.split()
    for s in w:
        if s in seen: continue
        c={'A':330,'B':370,'C':400}[t]+max(0,len(s)-2)*24; seen[s]=t
        p=FIX[s].split() if s in FIX else [y.replace('ü','v') for y in lazy_pinyin(s,v_to_u=False)]; k="'".join(p)
        assert len(p)==len(s) and re.fullmatch("[a-z']+",k),(s,k)
        o=d.setdefault(k,{})
        if s not in o: new+=1
        elif o[s]>c: low+=1
        o[s]=min(o.get(s,9999),c)
        if len(sys.argv)>1: print(s,k)
open(F,'w',encoding='utf-8').write('\n'.join(k+'\t'+' '.join(s+t36(c) for s,c in sorted(d[k].items(),key=lambda x:x[1])) for k in sorted(d)))
open(H+'/../web/data/zhq.txt','w',encoding='utf-8').write('\n'.join(' '.join(w for w,x in seen.items() if x==t) for t in 'AB'))
print('共',len(seen),'新加',new,'调低',low)
