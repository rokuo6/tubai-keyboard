"""日语词书的日文释义和英语说法 → jd.txt，第 n 行对应词库里的第 n 个词：英语\t日文
N5、N4 用自己写的 jd_n5.txt、jd_n4.txt；N3 以上用日本語 WordNet（NICT），只留有把握的；英语来自 JMdict（EDRDG，CC BY-SA）
用法：python3 -I jd_build.py jamdict.db jadef.py ../web/data"""
import sqlite3,sys,re,json,runpy,os,collections
DB,PK,W=sys.argv[1:4];H=os.path.dirname(os.path.abspath(__file__))
m=runpy.run_path(PK);pick,jd,deck=m['pick'],m['jd'],m['deck'];TH=2.6
c=sqlite3.connect(DB);kana=collections.defaultdict(list);kan=collections.defaultdict(set)
for i,t in c.execute('select idseq,text from Kana'): kana[t].append(i)
for i,t in c.execute('select idseq,text from Kanji'): kan[i].add(t)
# 词头排在前面的写法、有常用标记的优先
pri=collections.Counter()
for i,p in c.execute('select k.idseq,p.text from Kanji k join KJP p on p.kid=k.id'): pri[i]+=1
for i,p in c.execute('select k.idseq,p.text from Kana k join KNP p on p.kid=k.id'): pri[i]+=1
sen=collections.defaultdict(list)
mis=collections.defaultdict(set)
for s,t in c.execute('select sid,text from misc'): mis[s].add(t)
gl=collections.defaultdict(list)
for s,g in c.execute("select sid,text from SenseGloss where lang='eng'"): gl[s].append(g)
kb=collections.defaultdict(set)
for s,t in c.execute('select sid,text from stagk'): kb[s].add(t)
rb=collections.defaultdict(set)
for s,t in c.execute('select sid,text from stagr'): rb[s].add(t)
for s,i in c.execute('select id,idseq from Sense order by id'): sen[i].append(s)
hira=lambda t:''.join(chr(ord(x)-96) if 'ァ'<=x<='ヶ' else x for x in t)
kh=collections.defaultdict(set)
for t,l in kana.items(): kh[hira(t)].update(l)
OLD={'archaism','obsolete term','rare','rarely-used kanji form','vulgar expression or word','vulgar','derogatory','obsolete','rare term'}
def entry(d):
    w,r=re.sub('[〜～]','',d[1]),re.sub('[〜～]','',d[2]);al=[w]+[re.sub('[〜～]','',a) for a in d[7].split('・') if a]
    hasK=re.search('[\u4e00-\u9fff々]',w);best=None
    rs=[r]+([r[:-2]] if r.endswith('する') else [])+([r[:-1]] if r[-1:] in 'にとな' and '副' in d[4] else [])+([r[1:]] if r[:1] in 'おご' else [])
    for n,x in enumerate(rs):
        for i in kh.get(hira(x),()):
            ks=kan[i];s=pri[i]*.5-n*3
            if any((a[:len(a)-(len(r)-len(x))] if n and len(r)>len(x) and not r.endswith(x) else a[1:] if n and r.endswith(x) else a) in ks for a in al): s+=20
            elif hasK: continue
            elif not ks: s+=8
            elif x in kana and i in kana[x]: s+=3
            if '接尾' in d[4] or d[1][:1]=='〜': s+=0
            if best is None or s>best[0]: best=(s,i)
        if best and best[0]>=20: break
    return (best[1] if best else None),al,r
def eng(d):
    e,al,r=entry(d)
    if not e: return''
    o=[];n=0;used=set()
    suf=d[1][:1] in'〜～'
    for s in sen[e]:
        if mis[s]&OLD or kb[s] and not kb[s]&set(al) or rb[s] and r not in rb[s]: continue
        g=[]
        for t in gl[s]:
            t=re.sub(r'\s*\([^)]*\)','',t).strip(' .,;')
            if not t or t.lower() in used or len(t)>34: continue
            g.append(t);used.add(t.lower())
            if len(g)==(3 if not o else 2): break
        if not g: continue
        t=', '.join(g)
        while len(t)>40 and ', ' in t: t=t.rsplit(', ',1)[0]
        if o and n+len(t)>52: break
        o.append(t);n+=len(t)
        if len(o)==2: break
    return '; '.join(o)
cur=[None]
def gls(w):
    '''只用读音对得上的那个词条的英语'''
    e,al,r=cur[0];o=[]
    for si,s in enumerate(x for x in sen[e] if not mis[x]&OLD and not(kb[x] and not kb[x]&set(al)) and not(rb[x] and r not in rb[x])) if e else ():
        for gi,g in enumerate(gl[s]):
            g=re.sub('^(to|a|an|the|be) ','',re.sub(r'\s*\([^)]*\)','',g).strip().lower().rstrip('.!?'))
            if g: o.append((si,gi,g))
    return o
pick.__globals__['gl']=gls
own={}
for lv in (5,4):
    for l in open(f'{H}/jd_n{lv}.txt',encoding='utf-8'):
        i,_,t=l.strip().partition(' ');own[int(i)]=t
BADJ=re.compile('屈折言語|猛禽|^[をにがはのとで]|｛|かれらの|〔|[a-zA-Z]{12}');out=[];C=collections.Counter();T=collections.Counter()
N=max(d[0] for d in deck)+1;L=['\t']*N
for d in deck:
    j=own.get(d[0],'');T[d[6]]+=1
    if not j and not re.search('[〜～]',d[1]):
        cur[0]=entry(d);b,g=pick(d)
        if b and b[1] and b[0]>TH:
            j=re.sub(r'（[^（）]*）|\([^()]*\)','',jd[b[2]][0]).strip().rstrip('：:。');j='、'.join(dict.fromkeys(j.split('、')))
            if BADJ.search(j) or len(j)<3 or len(j)>60 or j in(d[1],d[2]) : j=''
    e=eng(d);L[d[0]]=e+'\t'+j;C[(d[6],'英')]+=bool(e);C[(d[6],'日')]+=bool(j)
open(W+'/jd.txt','w',encoding='utf-8').write('\n'.join(L))
print({lv:(T[lv],C[(lv,'英')],C[(lv,'日')]) for lv in (5,4,3,2,1)},os.path.getsize(W+'/jd.txt'))
