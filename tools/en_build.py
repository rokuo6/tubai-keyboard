"""英语词典 ew.txt：英语 → 中文（ECDICT，MIT）和日文（EJDict-hand，公有领域）。
英英释义和例句来自 WordNet 3（普林斯顿）。
用法：python3 -I en_build.py ecdict.csv ejdict目录 wordnet.zip ../web/data
一行一个词，按常用程度排：词\t音标\t哪些词书\t中文\t日文\t变化\t英文\t例句
"""
import csv,re,sys,glob,collections,zipfile
EC,EJ,WN,W=sys.argv[1:5]
TAG=['zk','gk','cet4','cet6','ky','toefl','ielts','gre'];D='0123456789abcdefghijklmnopqrstuvwxyz'
def t36(n):
    s=''
    while n: s=D[n%36]+s;n//=36
    return s or '0'
ej={}
for f in sorted(glob.glob(EJ+'/?.txt')):
    for l in open(f,encoding='utf-8'):
        k,_,v=l.rstrip('\n').partition('\t')
        for x in k.split(','): ej.setdefault(x.strip(),v)
def jdef(v):
    """取前几个意思，去掉记号，控制长度"""
    m=re.search('【([^】]+)】',v);ipa=re.split(r'[|,;]',m[1])[0].strip() if m else '';o=[];n=0
    for s in v.split(' / '):
        if re.match('《(略|記号)',s) : continue
        s=re.sub('《[^》]*》|【[^】]*】|〈([^〉]*)〉|[『』]',lambda x:x[1] or '',s) if False else re.sub('《[^》]*》|【[^】]*】|[『』]','',s)
        s=re.sub('〈[^〉]*〉','…',s);s=re.sub(r'\([^()]*\)|（[^（）]*）|\[[^\]]*\]','',s);s=s.replace('……','…').strip(' ;,')
        s=re.sub('^…+[をにがはと](?=.)',lambda x:x[0],s)
        g=[x.strip() for x in re.split('[,;]',s) if x.strip()][:3]
        if not g: continue
        t='、'.join(g)
        if t in o: continue
        if o and n+len(t)>24: break
        o.append(t[:34]);n+=len(t)
        if n>18 or len(o)>=3: break
    return '；'.join(o),ipa
PN={'vt':'v','vi':'v','a':'adj','ad':'adv','n':'n','v':'v','adv':'adv','adj':'adj','prep':'prep','conj':'conj','pron':'pron','int':'int','interj':'int','num':'num','art':'art','aux':'aux','pl':'n','abbr':'abbr'}
def zdef(t):
    o={}
    for l in t.replace('\\n','\n').split('\n'):
        l=l.strip()
        m=re.match(r'(vt|vi|a|ad|n|v|adv|adj|prep|conj|pron|interj|int|num|art|aux|pl|abbr)\.\s*(.*)',l)
        if not m:
            if not l or l[0]=='[' or re.search('的(过去|现在|复数|第三|比较|最高|名词)',l) or o: continue
            p,l2='',l
        else: p,l2=PN[m[1]],m[2]
        l2=re.sub(r'\([^)]*\)|（[^）]*）|<[^>]*>|\[[^\]]*\]','',l2)
        g=[x.strip(' .。') for x in re.split('[,，;；、]',l2) if x.strip(' .。')]
        x=o.setdefault(p,[]);x.extend(y for y in g if y not in x and re.search('[\u4e00-\u9fff]',y))
    r=[];n=0;lim=4 if len(o)<2 else 3
    for p,g in list(o.items())[:3]:
        if not g: continue
        s='，'.join(g[:lim])
        while len(s)>17 and '，' in s: s=s.rsplit('，',1)[0]
        if r and n+len(s)>26: break
        r.append((p+'. ' if p else '')+s);n+=len(s)
    return '；'.join(r)
z=zipfile.ZipFile(WN);SN=collections.defaultdict(list);GL={}
for pos,n in (('n','noun'),('v','verb'),('adj','adj'),('adv','adv')):
    for l in z.read(f'wordnet/data.{n}').decode().split('\n'):
        if re.match(r'\d{8} ',l): GL[l[:8]+pos]=l.split(' | ',1)[1].strip()
for l in z.read('wordnet/index.sense').decode().split('\n'):
    p=l.split(' ')
    if len(p)==4:
        lem,r=p[0].split('%');SN[lem].append((-int(p[3]),int(p[2]),p[1]+{'1':'n','2':'v','3':'adj','4':'adv','5':'adj'}[r[0]]))
for k in SN: SN[k].sort()
def wdef(w,zh):
    """最常用的那个意思。词性要和中文释义里的一样；例句要短，而且真的用到这个词"""
    ps=re.findall(r'(?:^|；)(\w+)\. ',zh);l=[x for x in SN.get(w.lower(),()) if x[2][8:] in ps] or SN.get(w.lower(),[])
    if not l: return '',''
    if ps and l[0][0]==0: l=sorted(l,key=lambda x:(ps.index(x[2][8:]) if x[2][8:] in ps else 9,x[1]))
    g=GL[l[0][2]];d=re.split(r'; "|;\s*$',g)[0];d=re.sub(r'\([^()]*\)','',d).strip(' ;:');d=re.sub(' +',' ',d)
    if len(d)>90: d=d.split(';')[0]
    if len(d)>100: d=''
    e=''
    for _,_,k in l[:3]:
        for x in re.findall(r'"([^"]+)"',GL[k]):
            if 12<=len(x)<=58 and ' ' in x and re.search(r'\b'+re.escape(w[:max(3,len(w)-2)]),x,re.I) and (not e or len(e)<18<len(x)): e=x
        if e: break
    return d,e
V='aeiou'
def reg(w):
    """规则变化，和 engine.js 里的 enReg 要一样"""
    s=w+'es' if re.search('(s|x|z|ch|sh|[^aeiou]o)$',w) else w[:-1]+'ies' if re.search('[^aeiou]y$',w) else w+'s'
    dbl=re.fullmatch('[^aeiou]*[aeiou][bdgklmnprt]',w) and len(w)>2
    st=w[:-1] if w.endswith('e') else w+w[-1] if dbl else w
    ed=w[:-1]+'ied' if re.search('[^aeiou]y$',w) else st+'ed'
    ing=(w if re.search('(ee|ye|oe)$',w) else w[:-2]+'y' if w.endswith('ie') else st)+'ing'
    er=w[:-1]+'ier' if re.search('[^aeiou]y$',w) else st+'er'
    return {'s':s,'3':s,'p':ed,'d':ed,'i':ing,'r':er,'t':er[:-1]+'st'}
R=[];seen=set();BAD=re.compile('fuck|shit|nigg|cunt|porn|rapist|slut|whore|faggot|pussy|dick$|^cock$')
for r in csv.DictReader(open(EC,encoding='utf-8')):
    w=r['word']
    if not re.fullmatch("[A-Za-z][a-z'-]*",w) or len(w)>18 or BAD.search(w): continue
    if len(w)==1 and w not in('a','I'): continue
    tags=r['tag'].split();f=int(r['frq'] or 0) or 99999;b=int(r['bnc'] or 0) or 99999;k=min(f,b*1.2)
    ex=dict(x.split(':',1) for x in r['exchange'].split('/') if ':' in x)
    lem=ex.get('0','');der=lem and lem!=w and '1' in ex
    if der and not tags: continue
    if der and set(tags)<={'ielts'} : continue
    if w[0].isupper() and not tags: continue
    if not tags and k>13000: continue
    z=zdef(r['translation'])
    if not z: continue
    j,ipa=jdef(ej.get(w) or ej.get(w.lower()) or '')
    if not ipa: ipa=r['phonetic'].replace('ә','ə').replace("'",'ˈ').replace(',','ˌ').replace(':','ː')
    g=reg(w);ir=[]
    ps=z
    for c in 'spd3irt':
        x=ex.get(c,'').split(',')[0].strip()
        if not re.fullmatch('[a-z-]+',x): continue
        if c=='s' and 'n.' not in z: continue
        if c in 'pdi3' and 'v.' not in z.replace('adv.',''): continue
        if c in 'rt' and 'adj.' not in z and 'adv.' not in z: continue
        ir.append(c+(x if x!=g[c] else ''))
    if j.startswith('=') and j[1:] in ej: j=jdef(ej[j[1:]])[0]
    if not tags and not j: continue
    R.append((k,w,ipa,sum(1<<i for i,t in enumerate(TAG) if t in tags),z,j,' '.join(ir),*wdef(w,z)))
R.sort(key=lambda x:(x[0],x[1]));t='\n'.join('\t'.join([w,i,t36(tg),z,j,f,e,x]).rstrip('\t') for _,w,i,tg,z,j,f,e,x in R)
open(W+'/ew.txt','w',encoding='utf-8').write(t)
print('英文释义',sum(1 for x in R if x[7]),sum(len(x[7]) for x in R),'例句',sum(1 for x in R if x[8]),sum(len(x[8]) for x in R));print(len(R),'词',len(t.encode()),'字节；没有日文的',sum(1 for x in R if not x[5]))
c=collections.Counter()
for x in R:
    for i,tt in enumerate(TAG):
        if x[3]>>i&1: c[tt]+=1
print(c)
