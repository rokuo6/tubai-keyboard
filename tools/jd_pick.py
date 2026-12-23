"""给词书里的每个词挑一条日文释义（日本语 WordNet）和英语说法（JMdict）。挑词义时英文、中文两边都要对得上"""
import json,glob,re,zipfile,collections,sys
DL='/tmp/claude-0/s/244031554510/scratchpad/dl/'
deck=json.load(open('/home/user/kana-ime/web/data/deck.json'))
eng={}
for f in sorted(glob.glob(DL+'npm/_langle_ja-en/package/dict-*.json')): eng.update(json.load(open(f)))
z=zipfile.ZipFile(DL+'omw/omw.zip')
def tab(n):
    for l in z.read(n).decode().split('\n')[1:]:
        p=l.split('\t')
        if len(p)>=3: yield p
jl=collections.defaultdict(set);jd=collections.defaultdict(list);ed=collections.defaultdict(list);zl=collections.defaultdict(set);ex=collections.defaultdict(dict)
for p in tab('omw-1.4/jpn/wn-data-jpn.tab'):
    if p[1]=='jpn:lemma': jl[p[2]].add(p[0])
    elif p[1]=='jpn:def': jd[p[0]].append(p[3])
    elif p[1]=='eng:def': ed[p[0]].append(p[3])
    elif p[1] in('eng:exe','jpn:exe'): ex[p[0]].setdefault(p[1][:3],{})[p[2]]=p[3]
for p in tab('omw-1.4/cow/wn-data-cmn.tab'):
    if 'lemma' in p[1]: zl[p[0]].add(p[2].replace('+','').rstrip('的地'))
w=zipfile.ZipFile(DL+'omw/wn.zip');el={};cnt=collections.Counter()
for pos,n in (('n','noun'),('v','verb'),('a','adj'),('r','adv')):
    for l in w.read(f'wordnet/data.{n}').decode().split('\n'):
        if not re.match(r'\d{8} ',l): continue
        t=l.split(' ');k=int(t[3],16);s=t[0]+'-'+pos;el[s]=[re.sub(r'\(.*\)','',t[4+2*i]).replace('_',' ').lower() for i in range(k)]
for l in w.read('wordnet/index.sense').decode().split('\n'):
    p=l.split(' ')
    if len(p)==4:
        lem,r=p[0].split('%');s=p[1]+'-'+{'1':'n','2':'v','3':'a','4':'r','5':'a'}[r[0]];cnt[(s,lem.replace('_',' '))]+=int(p[3]);cnt[s]+=int(p[3])
def gl(w):
    """[(第几个意思, 第几个说法, 文字)]"""
    o=[]
    for si,s in enumerate(eng.get(w) or []):
        for gi,g in enumerate(re.split('[,;/]',re.sub(r'\([^)]*\)','',s[1]))):
            g=re.sub('^(to|a|an|the|be) ','',g.strip().lower().rstrip('.!?'))
            if g: o.append((si,gi,g))
    return o
POS=lambda p:('v' if '動' in p else '')+('n' if '名' in p or '代' in p or '数' in p else '')+('a' if '形' in p or '連体' in p else '')+('rnav' if '副' in p or p=='' or '感' in p or '接' in p else '')
ew=collections.defaultdict(list)
for sy,l in el.items():
    for i,x in enumerate(l): ew[x].append(sy)
def pr(sy,lem):
    """这个英语说法说的是不是这个意思，有多大把握"""
    ss=ew[lem];t=sum(cnt[(x,lem)]+.6 for x in ss);return (cnt[(sy,lem)]+.6)/t
def pick(d):
    ws=[d[1]]+[a for a in d[7].split('・') if a]; ws=[re.sub('[〜～]','',x) for x in ws]
    if '動3' in d[4]: ws+=[x+'する' for x in ws if not x.endswith('する')]
    g=[x for w0 in ws[:3] for x in gl(w0)];zh=[re.sub(r'（[^）]*）','',t).strip().rstrip('的地') for t in re.split('[；，、]',d[5])]
    best=None;P=POS(d[4]);gs={}
    for si,gi,t in g: gs.setdefault(t,(si,gi))
    for s in set().union(*[jl.get(x,set()) for x in ws]) if ws else ():
        if s not in jd: continue
        sc=0;ev=0;m=0
        for e in el.get(s,[]):
            if e in gs:
                si,gi=gs[e];q=pr(s,e);sc+=6*q/(1+si*.7)/(1+gi*.25);ev+=1;m+=1
        for i,t in enumerate(zh):
            if t and t in zl.get(s,()): sc+=3/(1+i*.5)/len(zc[t])**.5;ev+=1
        if s[-1] not in P: sc-=1.5
        if m>1: sc+=.8
        if best is None or sc>best[0]: best=(sc,ev,s)
    return best,g
zc=collections.defaultdict(set)
for sy,l in zl.items():
    for x in l: zc[x].add(sy)
TH=1.6
if __name__=='__main__':
    import random;random.seed(3);C=collections.Counter();T=collections.Counter();S=[]
    for d in deck:
        b,g=pick(d);T[d[6]]+=1
        if b and b[1] and b[0]>TH: C[d[6]]+=1;S.append((d[6],d[1],d[5][:16],jd[b[2]][0],round(b[0],1)))
        elif b and random.random()<.004: print('没把握',d[1],d[5][:14],jd[b[2]][0],b[:2])
    print({k:f'{C[k]}/{T[k]}' for k in T})
    for lv in (5,4,3,2,1): print('\n'.join(map(str,random.sample([s for s in S if s[0]==lv],13))))
    S.sort(key=lambda x:x[4]);print('--- 刚过线的');print('\n'.join(map(str,S[:30])))
    D={d[1]:d for d in deck}
    for w in ('街','生む','早める','崩壊','家','相手','破る','サイト'): b=pick(D[w])[0];print(w,jd[b[2]],b[:2])
