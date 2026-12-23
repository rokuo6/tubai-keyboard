"""语法：tools/gram/n3.txt n2.txt n1.txt → web/data/grammar.json（N5、N4 原样保留）
需要 sudachipy + sudachidict_core + fugashi + unidic-lite，只用来自动标假名，两边不一致的列出来人工看。
用法：python gram_build.py ../../web/data/grammar.json
每条 4 行：句型|中文|接法|说明 / 例句|中文 ×2 / 填空句[答案]|中文|错1|错2|错3
例句里拿不准的读音直接写 {漢字|かな}；fix.txt 是「词=读音」的统一更正。"""
import sys,re,json,os,warnings
warnings.filterwarnings('ignore')
from sudachipy import Dictionary
import fugashi
H=os.path.dirname(os.path.abspath(__file__));S=Dictionary().create();G=fugashi.Tagger()
K=re.compile(r'[\u4e00-\u9fff々〆ヶ]');hira=lambda t:''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in t)
FIX=dict(l.strip().split('=') for l in open(H+'/fix.txt') if '=' in l) if os.path.exists(H+'/fix.txt') else {}
seen={};diff={}
def align(sf,rd):
    """食べ始め たべはじめ → [(食,た),(べ,None),(始,はじ),(め,None)]"""
    parts=re.findall(r'[\u4e00-\u9fff々〆ヶ]+|[^\u4e00-\u9fff々〆ヶ]+',sf)
    m=re.fullmatch(''.join('(.+?)' if K.match(p) else re.escape(hira(p)) for p in parts),rd)
    if not m:return None
    g=iter(m.groups());return[(p,next(g)) if K.match(p) else (p,None) for p in parts]
def segs(t):
    """→ [(文字, 读音或 None)]，读音按字符位置对齐"""
    out=[]
    for i,p in enumerate(re.split(r'(\{[^}]*\})',t)):
        if i%2:a,b=p[1:-1].split('|');out.append((a,b));continue
        if not p:continue
        ref={};o=0
        for w in G(p):
            o=p.index(w.surface,o);ref[o]=(w.surface,hira(w.feature.kana or ''));o+=len(w.surface)
        # 统一更正：最长的先
        pos=0;ms=[(m.start(),m.end(),k) for k in sorted(FIX,key=len,reverse=True) for m in re.finditer(re.escape(k),p)]
        use=[]
        for a,b,k in ms:
            if all(b<=x or a>=y for x,y,_ in use):use.append((a,b,k))
        toks=[];o=0
        for m in S.tokenize(p):toks.append((m.begin(),m.end(),m.surface(),hira(m.reading_form())))
        i2=0
        while i2<len(toks):
            a,b,sf,rd=toks[i2]
            hit=next((u for u in use if u[0]<b and u[1]>a),None)
            if hit:
                lo=min(a,hit[0]);j=i2
                while j<len(toks) and toks[j][0]<hit[1]:j+=1
                hi=toks[j-1][1]
                if lo<hit[0]:out.append((p[lo:hit[0]],None if not K.search(p[lo:hit[0]]) else '?'))
                al=align(hit[2],FIX[hit[2]]);assert al,hit;out+=al
                if hi>hit[1]:out.append((p[hit[1]:hi],None if not K.search(p[hit[1]:hi]) else '?'))
                i2=j;continue
            if K.search(sf):
                al=align(sf,rd)
                if not al:al=[(sf,'?')]
                r=ref.get(a)
                if r and r[0]==sf and r[1]!=rd:diff.setdefault((sf,rd,r[1]),t)
                elif not r or r[0]!=sf:diff.setdefault((sf,rd,'切法不同'),t)
                for x,y in al:
                    if y:seen.setdefault((sf,rd),t)
                out+=al
            else:out.append((sf,None))
            i2+=1
    mg=[]
    for a,b in out:
        if b is None and mg and mg[-1][1] is None:mg[-1]=(mg[-1][0]+a,None)
        else:mg.append((a,b))
    return mg
rb=lambda s:''.join(f'{{{a}|{b}}}' if b else a for a,b in s)
def cloze(t):
    a=t.index('[');b=t.index(']')-1;ans=t[a+1:b+1];s=segs(t.replace('[','').replace(']',''));o='';p=0;put=False
    for x,y in s:
        q=p+len(x)
        if q<=a or p>=b:o+=f'{{{x}|{y}}}' if y else x
        elif y:
            if not(p>=a and q<=b):return rb(segs(t[:a]))+'＿'+rb(segs(t[b+2:])),ans  # 答案切在汉字中间，前后分开标
            if not put:o+='＿';put=True
        else:
            o+=x[:max(0,a-p)]
            if not put:o+='＿';put=True
            o+=x[max(0,b-p):]
        p=q
    return o,ans
def main(out):
    old=[x for x in json.load(open(out)) if x['lv']>3];res=[]
    for lv in(3,2,1):
        sec='';rows=[];buf=[]
        for l in open(f'{H}/n{lv}.txt'):
            l=l.rstrip('\n')
            if l.startswith('@'):assert not buf,buf;sec=l[1:];continue
            if not l:continue
            buf.append(l)
            if len(buf)==4:rows.append((sec,buf));buf=[]
        assert not buf,buf
        for i,(sec,b) in enumerate(rows,1):
            h=b[0].split('|');e=[x.rsplit('|',1) for x in b[1:3]];q=b[3].rsplit('|',4)
            assert len(h)==4 and all(h),h;assert all(len(x)==2 for x in e),e;assert len(q)==5,q
            c,ans=cloze(q[0]);assert len({ans,*q[2:]})==4,q
            pr=h[0] if re.search('じょう|名词',h[0]) else ''.join(rb(segs(y)) if y not in '（）' else y for y in re.split('([（）])',h[0]) if y);x={'lv':lv,'k':sec,'p':h[0],'m':h[1],'st':h[2],'ex':h[3],'e':[[rb(segs(a)),z] for a,z in e],'q':[c,[ans,*q[2:]],q[1]],'id':f'g{lv}-{i}'}
            if pr!=h[0]:x['pr']=pr
            res.append(x)
        ps=[r[1][0].split('|')[0] for r in rows];assert len(ps)==len(set(ps)),[p for p in ps if ps.count(p)>1]
        print('N%d'%lv,len(rows),'组',len({r[0] for r in rows}))
    json.dump(old+res,open(out,'w'),ensure_ascii=False,separators=(',',':'));print('字节',os.path.getsize(out))
    return res
if __name__=='__main__':
    main(sys.argv[1])
    if len(sys.argv)>2:
        with open(sys.argv[2],'w') as f:
            f.write('== 两边不一致\n'+'\n'.join(f'{a} {b} / {c}\t{t}' for (a,b,c),t in sorted(diff.items(),key=lambda x:x[0][2]=='切法不同')))
            f.write('\n== 全部\n'+'  '.join(f'{a}={b}' for a,b in sorted(seen)))
