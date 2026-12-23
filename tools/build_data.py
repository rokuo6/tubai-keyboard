"""Build every data file the keyboard loads. Usage: python3 build_data.py <dl_dir> <out_dir>
Sources (see web/credits): mozc dictionary_oss, eggrolls JLPT decks, @langle/ja + ja-zh + ja-en,
rime-pinyin-simp, wordfreq, KANJIDIC2 (jamdict-data), kanjium, OpenCC, emojibase."""
import sys,json,csv,re,glob,math,sqlite3,collections,os
import numpy as np
from concurrent.futures import ThreadPoolExecutor
DL,OUT=sys.argv[1],sys.argv[2]
only=set(sys.argv[3:]); KK=int(os.environ.get('KK','420'))
def want(k): return not only or k in only
def w(name,text):
    open(f'{OUT}/{name}','w',encoding='utf-8').write(text); print(name,len(text.encode())//1024,'KB',flush=True)
b36='0123456789abcdefghijklmnopqrstuvwxyz'
def t36(n):
    n=max(0,int(n)); s=''
    while True:
        n,r=divmod(n,36); s=b36[r]+s
        if n==0: return s
K2H=lambda t:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in t)
H2K=lambda t:''.join(chr(ord(c)+96) if 'ぁ'<=c<='ゖ' else c for c in t)
isk=lambda c:'\u4e00'<=c<='\u9fff' or c=='々' or '\u3400'<=c<='\u4dbf'

# ---------- learner deck ----------
rows=[r for r in csv.reader(open(f'{DL}/anki-jlpt-decks/deck-source/notes.csv',encoding='utf-8'),delimiter='\t') if not r[0].startswith('#')]
CIR='⓪①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮'
def ruby(t):
    """anki 'x 漢字[かんじ]' -> '{漢字|かんじ}', <b> -> '*'"""
    t=re.sub(r'</?b>','*',t)
    t=re.sub(r'(^|[ *])([^ *\[\]]+)\[([^\]]*)\]',lambda m:(m[1] if m[1]=='*' else '')+'{'+m[2]+'|'+m[3]+'}',t)
    return re.sub(r'<[^>]+>','',t).replace(' ','').replace('&nbsp;','')
plain=lambda t:re.sub(r'\[[^\]]*\]','',re.sub(r'<[^>]+>','',t)).replace(' ','')
LV={'1-N5':5,'2-N4':4,'3-N3':3,'4-N2':2,'5-N1':1}
deck=[];exs=[];ordr=[]
for i,r in enumerate(rows):
    word=plain(r[3]); p=r[1].split('::'); lv=LV[p[1]]
    rd=r[6]; origin=''
    if not re.fullmatch('[〜～ぁ-ヿー・（）]+',rd):
        origin=rd; rd=word
    alts=[a for a in re.split('[・；;/／、]',re.sub('「[^」]*」','',plain(r[9]))) if a and re.fullmatch('[〜々\u4e00-\u9fffぁ-ヿー]+',a) and len(a)<9 and (any(isk(c) for c in a) or K2H(a)[:1]==K2H(rd)[:1])]
    if any(isk(c) for c in r[9]) and re.search('[にのはがをで]',plain(r[9])) and len(plain(r[9]))>8: alts=[a for a in alts if len(a)<=5 and sum(isk(c) for c in a) and K2H(a)[-1]==K2H(rd)[-1]]
    ac=','.join(str(CIR.index(c)) for c in r[4] if c in CIR) if '+' not in r[4] else ''
    note=plain(r[9]) if r[9] and not alts else ''
    e=[];rel=[]
    for k in (11,17,23,29):
        if len(r)<=k+4 or not r[k+1]: continue
        if r[k]: rel.append([r[k],ruby(r[k+2]).replace('*',''),r[k+3]])
        else: e.append([ruby(r[k+2]),r[k+3]])
    deck.append([i,word,rd,ac,r[5],r[7],lv,'・'.join(alts[:3]),origin,note,0]); exs.append([i,e,rel])
    try: rk=float(r[35])
    except ValueError: rk=99999
    ordr.append((-lv,p[2][0] if len(p)>2 else '0',rk,i))
for n,(_,_,_,i) in enumerate(sorted(ordr)): deck[i][10]=n
idx={}
for d in deck:
    for s in [d[1]]+[a for a in d[7].split('・') if a]: idx.setdefault(s,d[0])
if want('deck'):
    w('deck.json','[\n'+',\n'.join(json.dumps(d,ensure_ascii=False,separators=(',',':')) for d in deck)+'\n]')
    w('examples.json','[\n'+',\n'.join(json.dumps(d,ensure_ascii=False,separators=(',',':')) for d in exs)+'\n]')

# ---------- extended glosses ----------
ent={}
for f in sorted(glob.glob(f'{DL}/npm/_langle_ja/package/entries/dict-*.json')): ent.update(json.load(open(f)))
zhg={}
for f in sorted(glob.glob(f'{DL}/npm/_langle_ja-zh/package/dict-*.json')): zhg.update(json.load(open(f)))
rank={x:i for i,x in enumerate(json.load(open(f'{DL}/npm/_langle_ja/package/freq.json')))}
if want('ext'):
    out=[]
    for k,v in ent.items():
        if k in idx or k not in zhg or rank.get(k,10**9)>62000: continue
        g=[]
        for s in zhg[k][0]:
            x=s[1].strip()
            if x and x not in g and len(x)<46: g.append(x)
        if not g: continue
        rd=[x for x in v[2] if re.fullmatch('[ぁ-ヿー・]+',x)][:2]
        if not rd or re.search('[A-Za-zＡ-Ｚａ-ｚα-ωΑ-Ω0-9]',k): continue
        al=[a for a in v[0] if any(isk(c) for c in a)][:2] if not any(isk(c) for c in k) else []
        out.append('\t'.join([k,','.join(rd),','.join(v[3][:3]),'；'.join(g[:3]),str(rank[k]),','.join(al)]))
    w('ext.txt','\n'.join(out))

# ---------- english -> japanese, english words ----------
if want('en'):
    from wordfreq import top_n_list,zipf_frequency
    eng={}
    for f in sorted(glob.glob(f'{DL}/npm/_langle_ja-en/package/dict-*.json')): eng.update(json.load(open(f)))
    m=collections.defaultdict(list)
    for d in deck:
        for s in [d[1]]+d[7].split('・'):
            if s in eng:
                for si,sn in enumerate(eng[s][:2]):
                    for gi,g in enumerate(re.split('[,;/]',re.sub(r'\([^)]*\)','',sn[1]))):
                        g=re.sub('^(to|a|an|the|be) ','',g.strip().lower())
                        if re.fullmatch("[a-z][a-z' -]*",g) and g.count(' ')<2: m[g].append((si*3+min(gi,3)+(5-d[6])*1.2,d[0]))
                break
    lines=[]
    for g,l in m.items():
        ids=[]
        for _,i in sorted(l):
            if i not in ids: ids.append(i)
        lines.append(g+'\t'+' '.join(map(str,ids[:4])))
    w('en2ja.txt','\n'.join(lines))
    bad=re.compile("(fuck|shit|nigg|cunt|porn|rape|slut|whore|fag)")
    words=[x for x in top_n_list('en',34000) if re.fullmatch("[a-z]+('[a-z]+)?",x) and not bad.search(x) and (len(x)>2 or x in 'a i am an as at be by do go he hi if in is it me my no of oh ok on or so to up us we'.split())][:22000]
    w('en.txt','\n'.join(words))

# ---------- kanji table ----------
import opencc
from opencc import OpenCC
from pypinyin import pinyin,lazy_pinyin,Style
t2s=OpenCC('t2s'); J2T={}
for l in open(os.path.dirname(opencc.__file__)+'/dictionary/JPVariants.txt',encoding='utf-8'):
    t,j=l.rstrip('\n').split('\t')
    for x in j.split(): J2T.setdefault(x,t)
SIMP={'働':'动','込':'込','円':'元','芸':'艺','缶':'罐','弁':'辩','糸':'丝','叶':'叶','浜':'滨','欠':'缺','予':'预','体':'体','仏':'佛','仮':'假','払':'拂','戻':'戾','拠':'据','歩':'步','毎':'每','渋':'涩','塩':'盐','斉':'齐','竜':'龙','滝':'泷','匂':'匂','円':'圆','桜':'樱','沢':'泽','黒':'黑','徳':'德','恵':'惠','巣':'巢','暦':'历','歴':'历','様':'样','鉄':'铁','霊':'灵','両':'两','窓':'窗','収':'收','従':'从','剰':'剩','壌':'壤','嬢':'娘','浄':'净','縄':'绳','譲':'让','醸':'酿','錠':'锭','頼':'赖','瀬':'濑','郷':'乡','隣':'邻','粋':'粹','酔':'醉','砕':'碎','雑':'杂','稲':'稻','焼':'烧','暁':'晓','検':'检','険':'险','剣':'剑','験':'验','倹':'俭','顕':'显','県':'县','圏':'圈','巻':'卷','拝':'拜','頬':'颊','麺':'面','餅':'饼'}
def simp(c):
    if c in SIMP: return SIMP[c]
    return t2s.convert(J2T.get(c,c))[:1] or c
EXTRA={'働':'dong','込':'yu ru','畑':'tian','峠':'qia ka','辻':'shi','枠':'hua zha','匂':'yun xiong','塀':'ping','腺':'xian','搾':'zha','躾':'mei','笹':'shi ti','凪':'zhi','俣':'yu','椛':'hua','鰯':'ruo','麿':'mo','榊':'shen','噺':'xin','雫':'xia na','喰':'can shi','芸':'yi yun','缶':'guan fou','糸':'si mi','欠':'qian que','予':'yu','浜':'bin bang','叶':'ye xie','仏':'fo','払':'fu','円':'yuan','戻':'li ti','弁':'bian','歳':'sui','駅':'yi','毎':'mei','歩':'bu','栃':'li','杢':'jie','塚':'zhong','遥':'yao','逢':'feng','頃':'qing','喧':'xuan','嬉':'xi','掴':'guo','頑':'wan','張':'zhang','嘘':'xu','咲':'xiao','叱':'chi','頬':'jia','餅':'bing','濡':'ru','覗':'si','誰':'shui shei','凄':'qi','綺':'qi','麗':'li','賑':'zhen','扉':'fei','呟':'xuan','囁':'nie','睨':'ni','頷':'han','嫌':'xian','辛':'xin','楽':'le yue','着':'zhe zhuo','長':'chang zhang','行':'xing hang','重':'zhong chong','会':'hui','都':'du dou','地':'di de','的':'de di','得':'de','了':'le liao','還':'huan hai','大':'da','調':'diao tiao','便':'bian pian','数':'shu','何':'he','車':'che','石':'shi','色':'se','薄':'bo bao','落':'luo la','露':'lu lou','血':'xue xie','熟':'shu shou','給':'gei ji','読':'du','覚':'jue jiao','参':'can','乾':'gan','相':'xiang','度':'du','分':'fen','差':'cha','降':'jiang xiang','単':'dan','弾':'tan dan','伝':'chuan zhuan','似':'si shi','角':'jiao','少':'shao','中':'zhong','空':'kong','正':'zheng','種':'zhong','背':'bei','曲':'qu','散':'san','好':'hao','女':'nv','緑':'lv','旅':'lv','律':'lv','率':'lv shuai','慮':'lv','履':'lv','呂':'lv','略':'lve','虐':'nve'}
def pys(c):
    if c in EXTRA: return EXTRA[c].split()
    o=[]
    for x in (simp(c),c):
        for p in pinyin(x,style=Style.NORMAL,heteronym=True)[0][:2 if x==simp(c) else 1]:
            p=p.replace('ü','v').replace('ê','e')
            if re.fullmatch('[a-z]+',p) and p not in o: o.append(p)
    return o[:3]
con=sqlite3.connect(f'{DL}/jam/jamdict_data-1.5/jamdict_data/jamdict.db')
kr=collections.defaultdict(lambda:([],[]))
for lit,t,v in con.execute("select c.literal,r.r_type,r.value from character c join rm_group g on g.cid=c.id join reading r on r.gid=g.id where r.r_type in('ja_on','ja_kun')" if 'id' in [x[1] for x in con.execute('pragma table_info(character)')] else "select c.literal,r.r_type,r.value from character c join rm_group g on g.cid=c.ID join reading r on r.gid=g.ID where r.r_type in('ja_on','ja_kun')"):
    a=kr[lit][0 if t=='ja_on' else 1]; v=K2H(v).strip('-')
    if v not in a: a.append(v)

# ---------- mozc lexicon ----------
MZ=f'{DL}/mozc/src/data/dictionary_oss'
def load_mozc():
    pos=[l.rstrip('\n').split(' ',1)[1] for l in open(f'{MZ}/id.def',encoding='utf-8')]
    keepw=set()
    for d in deck:
        rd=K2H(d[2].strip('〜～'))
        for s in [d[1]]+d[7].split('・'): keepw.add((rd,s.strip('〜～')))
    for k,v in ent.items():
        if rank.get(k,10**9)<45000:
            for rd in v[2][:2]:
                keepw.add((K2H(rd),k))
                for a in v[0][:2]: keepw.add((K2H(rd),a))
    best={}
    ok=re.compile('[ぁ-ゖー・]+')
    for i in range(10):
        for l in open(f'{MZ}/dictionary0{i}.txt',encoding='utf-8'):
            r,a,b,k,s=l.rstrip('\n').split('\t')[:5]; k=int(k)
            if len(r)>14 or not ok.fullmatch(r): continue
            nm='人名' in pos[int(a)]
            if k<(4300 if nm else 5150) or (r,s) in keepw and k<9500:
                key=(r,s,a,b)
                if k<best.get(key,99999): best[key]=k
    return pos,best,keepw
if want('lex') or want('mean') or want('kanji'):
    pos,best,keepw=load_mozc(); print('lex entries',len(best),'ids',len({a for _,_,a,_ in best}),len({b for *_,b in best}))
    # at most 3 POS variants per (reading,surface)
    grp=collections.defaultdict(list)
    for (r,s,a,b),k in best.items(): grp[(r,s)].append((k,int(a),int(b)))
    have=set(grp)
    # learner words that mozc lacks get a generic noun/adverb entry
    miss=[(r,s) for r,s in keepw if (r,s) not in have and re.fullmatch('[ぁ-ゖー]+',r) and s and len(r)<15 and s in idx]
    for r,s in miss: grp[(r,s)].append((6500,1851,1851))
    print('added',len(miss))
if want('lex'):
    raw=np.fromstring(open(f'{MZ}/connection_single_column.txt').read(),sep='\n',dtype=np.int32) if False else np.loadtxt(f'{MZ}/connection_single_column.txt',dtype=np.int32)
    n=raw[0]; M=raw[1:].reshape(n,n).astype(np.float32)   # M[rid_left][lid_right]
    lw=collections.Counter();rw=collections.Counter()
    ents=[]
    for (r,s),l in grp.items():
        for k,a,b in [x for j,x in enumerate(sorted(l)) if j<2 or x[0]<5150]: ents.append((r,s,a,b,k)); lw[a]+=math.exp(-k/1500); rw[b]+=math.exp(-k/1500)
    lw[0]+=1;rw[0]+=1
    # how often each id is really used when converting the example sentences (tools/usage.js)
    uf=os.path.join(os.path.dirname(os.path.abspath(__file__)),'usage.json')
    use=json.load(open(uf)) if os.path.exists(uf) else {'l':{},'r':{}}
    ul={i:use['l'].get(str(i),0)+.02*lw[i]/max(lw.values()) for i in lw}; ur={i:use['r'].get(str(i),0)+.02*rw[i]/max(rw.values()) for i in rw}
    def cluster(X,ids,wt,K):
        """weighted k-means; frequent ids (particles, auxiliaries) seed their own cluster"""
        ids=sorted(ids,key=lambda i:-wt[i]); A=X[ids]; W=np.array([wt[i] for i in ids],dtype=np.float32)
        proj=A@np.random.default_rng(1).normal(size=(A.shape[1],200)).astype(np.float32)/14
        C=proj[:K].copy()
        for _ in range(12):
            d=(proj**2).sum(1)[:,None]+(C**2).sum(1)[None]-2*proj@C.T; lab=d.argmin(1)
            for c in range(len(C)):
                m=lab==c
                if m.any(): C[c]=(proj[m]*W[m,None]).sum(0)/W[m].sum()
        lab[ids.index(0)]=K
        return dict(zip(ids,lab))
    lids=list(lw);rids=list(rw)
    with ThreadPoolExecutor(2) as ex:
        f1=ex.submit(cluster,M.T[:, rids]*np.sqrt(np.array([ur[i] for i in rids],dtype=np.float32)+.05),lids,ul,min(KK,len(lids)-1)); f2=ex.submit(cluster,M[:, lids]*np.sqrt(np.array([ul[i] for i in lids],dtype=np.float32)+.05),rids,ur,min(KK,len(rids)-1)); L=f1.result();R=f2.result()
    lset=sorted(set(L.values()));rset=sorted(set(R.values())); li={c:i for i,c in enumerate(lset)}; ri={c:i for i,c in enumerate(rset)}
    L={k:li[v] for k,v in L.items()};R={k:ri[v] for k,v in R.items()}
    S=np.zeros((len(rset),len(lset)));Wt=np.zeros_like(S)
    lw_=np.array([ul[i]+1e-6 for i in lids]);la=np.array([L[i] for i in lids])
    for rr in rids:
        row=M[rr,lids]*lw_*(ur[rr]+1e-6); np.add.at(S[R[rr]],la,row); np.add.at(Wt[R[rr]],la,lw_*(ur[rr]+1e-6))
    Q=np.rint(S/np.maximum(Wt,1e-30)).astype(int)
    print('clusters',Q.shape)
    if KK>5000: json.dump({'l':{str(v):int(k) for k,v in L.items()},'r':{str(v):int(k) for k,v in R.items()}},open(f'{OUT}/ids.json','w'))
    CAT=[('助詞','助'),('助動詞','助動'),('動詞,非自立','補動'),('動詞,接尾','補動'),('動詞','動'),('形容詞,非自立','補形'),('形容詞','形'),('名詞,接尾','接尾'),('名詞,固有','固'),('名詞,形容動詞','ナ'),('名詞,サ変','サ'),('名詞,代名詞','代'),('名詞,数','数'),('名詞,非自立','形式'),('名詞','名'),('副詞','副'),('連体詞','連体'),('接続詞','接'),('感動詞','感'),('接頭','接頭'),('記号','記')]
    def cat(a):
        for p,c in CAT:
            if pos[a].startswith(p): return c
        return '他'
    pid={};plist=[]
    def pi(a,b):
        k=(L[a],R[b],cat(a))
        if k not in pid: pid[k]=len(plist); plist.append(list(k))
        return pid[k]
    by=collections.defaultdict(dict)
    for r,s,a,b,k in ents:
        q=pi(a,b); key=('' if s==r else '^' if s==H2K(r) else s,q)
        if k<by[r].get(key,99999): by[r][key]=k
    lines=[]
    for r in sorted(by):
        lines.append(r+'\t'+'\t'.join(f'{s},{t36(q)},{t36(k)}' for (s,q),k in sorted(by[r].items(),key=lambda x:x[1]) if ',' not in s))
    w('lex.txt','\n'.join(lines))
    noun=[L[1851],R[1851]]
    w('conn.json',json.dumps({'r':len(rset),'l':len(lset),'bosR':R[0],'eosL':L[0],'noun':pi(1851,1851),'pos':plist,'m':''.join(chr(48+(v:=min(max(int(x),0),16383))//128)+chr(48+v%128) for x in Q.ravel())},ensure_ascii=False,separators=(',',':')))
if want('kanji'):
    cs=collections.Counter()
    for (r,s) in grp:
        for c in s:
            if isk(c) and c!='々': cs[c]+=1
    for d in deck:
        for c in d[1]+d[7]:
            if isk(c) and c!='々': cs[c]+=50
    out=[]
    for c,_ in cs.most_common():
        p=pys(c)
        if not p: continue
        sm=simp(c); tone=pinyin(sm,style=Style.TONE)[0][0]
        on,kun=kr[c]
        out.append('\t'.join([c,' '.join(p),sm if sm!=c else '',tone,','.join(on),','.join(kun[:10])]))
    w('kanji.txt','\n'.join(out))
if want('mean'):
    LVL={d[0]:d[6] for d in deck}
    def best_of(v):
        o={}
        for j,i in v: o[i]=min(o.get(i,9),j)
        return sorted(((j,i) for i,j in o.items()),key=lambda x:(x[0]>0,-LVL[x[1]]+(x[0]*.4),x[1]))[:14]
    m=collections.defaultdict(list)
    for d in sorted(deck,key=lambda d:-d[6]):
        if d[1][0] in '〜～' : continue
        toks=[]
        for t in re.split('[；，、;,／/]',re.sub('（[^）]*）|\\([^)]*\\)','',d[5])):
            t=re.sub('[……。！？“”‘’ ]','',t)
            for v in (t,re.sub('(的|地)$','',t)):
                if v and v not in toks and len(v)<=5 and all('\u4e00'<=c<='\u9fff' for c in v): toks.append(v)
        for j,t in enumerate(toks[:6]): m["'".join(x.replace('ü','v') for x in lazy_pinyin(t,v_to_u=False))].append((j,d[0]))
    extra=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/extra_meanings.json')) if os.path.exists(os.path.dirname(os.path.abspath(__file__))+'/extra_meanings.json') else {}
    for t,wd in extra.items():
        for x in wd.split():
            if x in idx: m["'".join(lazy_pinyin(t,v_to_u=False))].insert(0,(0,idx[x]))
            else: print('extra missing',x)
    w('mean.txt','\n'.join(k+'\t'+' '.join(str(i)+('' if j==0 else '~') for j,i in best_of(v)) for k,v in sorted(m.items())))

# ---------- chinese pinyin lexicon ----------
if want('zh'):
    from wordfreq import get_frequency_dict
    rime=collections.defaultdict(dict); tot=0
    for l in open(f'{DL}/rime-pinyin-simp/pinyin_simp.dict.yaml',encoding='utf-8'):
        p=l.rstrip('\n').split('\t')
        if len(p)==3 and re.fullmatch('[a-z ]+',p[1]): rime[p[0]][p[1]]=int(p[2]); tot+=int(p[2])
    out=collections.defaultdict(dict)
    zf={}
    for x,f in get_frequency_dict('zh','best').items():
        if all('\u4e00'<=c<='\u9fff' for c in x) and len(x)<=6: zf[x]=math.log10(f)+9
    zf=dict(sorted(zf.items(),key=lambda x:-x[1])[:90000])
    seen=0
    for s,ps in rime.items():
        t=sum(ps.values()) or 1
        for p,c in ps.items():
            pr=(c+.3)/tot; z=zf.get(s)
            if z: lp=(math.log(pr)+ (z-9)*2.302585+math.log(max(c/t,1e-4)))/2
            else: lp=math.log(pr)-(1.2 if len(s)>1 else .6)
            if len(s)==1 and c==0 and not z: continue
            out[p.replace(' ',"'")][s]=-lp
    for s,z in zf.items():
        if s in rime or len(s)<2 or z<2.2: continue
        p="'".join(x.replace('ü','v') for x in lazy_pinyin(s,v_to_u=False)); 
        if not re.fullmatch("[a-z']+",p): continue
        out[p][s]=-(z-9)*2.302585+1.0; seen+=1
    print('wordfreq added',seen)
    for f in ['zh_extra.txt']:
        fp=os.path.join(os.path.dirname(os.path.abspath(__file__)),f)
        if os.path.exists(fp):
            for l in open(fp,encoding='utf-8'):
                s,*c=l.split(); p="'".join(x.replace('ü','v') for x in lazy_pinyin(s,v_to_u=False)); out[p][s]=min(out[p].get(s,99),float(c[0]) if c else 10.5)
    lines=[]
    for p in sorted(out):
        it=sorted(out[p].items(),key=lambda x:x[1])[:70 if "'" not in p else 24]
        lines.append(p+'\t'+' '.join(s+t36(round(c*40)) for s,c in it))
    w('zh.txt','\n'.join(lines))

# ---------- emoji ----------
if want('emoji'):
    d=json.load(open(f'{DL}/npm/emojibase-data/package/zh/data.json')); ja=json.load(open(f'{DL}/npm/emojibase-data/package/ja/data.json')); jm={x['hexcode']:x for x in ja}
    g=collections.defaultdict(list)
    for x in sorted(d,key=lambda x:x.get('order',9999)):
        if x.get('group') in (None,2) or x['version']>15 : continue
        if x['group']==9 and x['hexcode'] not in('1F3C1','1F6A9','1F38C','1F3F4','1F3F3','1F3F3-FE0F-200D-1F308','1F1E8-1F1F3','1F1EF-1F1F5','1F1FA-1F1F8','1F1EC-1F1E7','1F1F0-1F1F7','1F1EB-1F1F7','1F1E9-1F1EA','1F1EE-1F1F9','1F1EA-1F1F8','1F1E8-1F1E6','1F1E6-1F1FA'): continue
        g[x['group']].append([x['emoji'],x['label'],' '.join(x.get('tags',[])[:6]),jm.get(x['hexcode'],{}).get('label','')])
    w('emoji.json','[\n'+',\n'.join(json.dumps(g[k],ensure_ascii=False,separators=(',',':')) for k in [0,1,3,4,5,6,7,8,9])+'\n]')
