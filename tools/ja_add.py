"""把 ja_add.txt 里的词并进 lex.txt（能打出来）和 ext.txt（有中文意思）。重复运行结果一样。"""
import os,re
H=os.path.dirname(os.path.abspath(__file__));W=H+'/../web/data/';D='0123456789abcdefghijklmnopqrstuvwxyz'
def t36(n):
    s=''
    while n: s=D[n%36]+s;n//=36
    return s or '0'
kata=lambda t:''.join(chr(ord(c)+96) if 'ぁ'<=c<='ゖ' else c for c in t)
lex=[l.split('\t',1) for l in open(W+'lex.txt',encoding='utf-8').read().split('\n')];L=dict(lex)
def rows(v):return [x.split(',') for x in v.split('\t')]
def surf(r,s):return '' if s==r else '^' if s==kata(r) else s
def put(r,s,p,c):
    v=rows(L[r]) if r in L else [];k=surf(r,s)
    for x in v:
        if x[0]==k:
            if int(x[2],36)>c:x[2]=t36(c)
            break
    else:v.append([k,p,t36(c)])
    v.sort(key=lambda x:int(x[2],36));L[r]='\t'.join(','.join(x) for x in v)
# 动词的各种形照着 バズる 抄
BZ=[(r[2:],x[0][2:] if x[0]!='^' else None,x[1],int(x[2],36)) for r,v in L.items() if r.startswith('ばず') for x in rows(v) if x[0].startswith('バズ')]
ext=[l.split('\t') for l in open(W+'ext.txt',encoding='utf-8').read().split('\n')];E={}
for x in ext:
    for s in [x[0]]+(x[5].split(',') if len(x)>5 and x[5] else []):E.setdefault(s,[]).append(x)
n=m=0
for l in open(H+'/ja_add.txt',encoding='utf-8'):
    if l[0]=='#' or not l.strip():continue
    s,r,t,z=l.rstrip('\n').split('\t');k=len(r)
    if t=='5r':
        for a,b,p,c in BZ:put(r[:-1]+a,s[:-1]+(b if b is not None else kata(a)),p,min(c,4300))
        put(r,s,'c4',3400)
    elif len(s)>1 or r not in L:put(r,s,{'adj':'15'}.get(t,'5'),{'=':3000}.get(t,3300))
    if z and not any(hr==r for x in E.get(s,[]) for hr in x[1].split(',')):
        ext.append([s,r,{'5r':'v5r','adj':'adj-i','int':'int'}.get(t,'n'),z,'8000','']);E.setdefault(s,[]).append(ext[-1]);n+=1
    m+=1
open(W+'lex.txt','w',encoding='utf-8').write('\n'.join(k+'\t'+L[k] for k in sorted(L)))
open(W+'ext.txt','w',encoding='utf-8').write('\n'.join('\t'.join(x) for x in ext))
print('词',m,'新释义',n)
