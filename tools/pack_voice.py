"""把合成好的 mp3 打成包，生成 web/voice/index.json。用法：python3 tools/pack_voice.py <vv 目录> [输出目录] [句子表]
网页放不下 N3–N1 的语法例句，所以网页用 lines.json，安装包用 lines_apk.json
包的编号 = 等级*1000+第几包，流行语、假名、语法例句是 9000 起。这样加新词只会动对应的那几包。
index：{size:{包名:字节}, lv:{角色:[录全了的等级]}, p:{角色:{包号:[编号,长度,编号,长度…]}}}，位置由长度累加得到"""
import json,os,sys,hashlib
from loud import gains,tails,apply
MAX=256*2**20  # 一个页面（所有文件加起来）最多这么大。录音末尾的空白已经剪掉了，再超就得删东西
V=sys.argv[1];W=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web')
O=sys.argv[2] if len(sys.argv)>2 else W+'/voice';os.makedirs(O,exist_ok=True)
deck=sorted(json.load(open(W+'/data/deck.json')),key=lambda d:(-d[6],d[10]))
lines=list(dict.fromkeys(json.load(open(V+'/'+(sys.argv[3] if len(sys.argv)>3 else 'lines.json')))+[w[k] for w in json.load(open(W+'/data/slang.json'))['l'] for k in('w','ex')]))
ix={'size':{},'h':{},'lv':{},'p':{}}
def pack(v,base,items,per):
    p=ix['p'].setdefault(v,{});k=base
    for a in range(0,len(items),per):
        b=b'';m=[]
        for i,f in items[a:a+per]:
            d=apply(open(f,'rb').read(),G.get(f,(0,0))[1])
            c=T.get(f,(0,0))[1]
            if c: d=d[:-96*c]
            if len(d)<300: print('太短',f);continue
            m+=[i,len(d)];b+=d
        if not b: continue
        n=f'{v}-{k}';q=f'{O}/{n}.mp3'
        if not(os.path.exists(q) and open(q,'rb').read()==b): open(q,'wb').write(b)
        ix['size'][n]=len(b);ix['h'][n]=hashlib.md5(b).hexdigest()[:6];p[str(k)]=m;k+=1
def word(v,i):
    for d in('words2','words'):
        f=f'{V}/{d}/{v}/{i}.mp3'
        if os.path.exists(f): return f
import glob
G=gains([f for v in('3','47','16','8') for d in('words','words2','lines') for f in glob.glob(f'{V}/{d}/{v}/*.mp3')],V+'/gain.json')
T=tails([f for g in('words/3','words/47','words/8','words2/3','words2/47','words2/8','ex') for f in glob.glob(f'{V}/{g}/*.mp3')],V+'/tail.json')  # 九州空和流行语末尾本来就没多少空白，不剪
T={f:c for f,c in T.items() if not('/16/' in f or '/lines/' in f)}
for v in('3','47','16','8'):
    pack(v,9000,[('t:'+t,f) for t in lines if os.path.exists(f:=f'{V}/lines/{v}/{hashlib.md5(t.encode()).hexdigest()[:12]}.mp3')],160)
    ix['lv'][v]=[]
    for l in(5,4,3,2,1):
        ids=[d[0] for d in deck if d[6]==l];g=[(i,f) for i in ids if (f:=word(v,i))]
        if len(g)<len(ids)*.98: print(v,f'N{l} 还没录完',len(g),'/',len(ids));continue
        ix['lv'][v].append(l);pack(v,l*1000,g,160)
for l in(5,4,3,2,1): pack('ex',l*1000,[(f'{d[0]}.{n}',f) for d in deck if d[6]==l for n in(0,1) if os.path.exists(f:=f'{V}/ex/{d[0]}.{n}.mp3')],110)
json.dump(ix,open(O+'/index.json','w'),ensure_ascii=False,separators=(',',':'))
for v,p in ix['p'].items(): print(v,ix['lv'].get(v,''),sum(len(m) for m in p.values())//2,'条',len(p),'包',round(sum(z for n,z in ix['size'].items() if n.startswith(v+'-'))/1e6,1),'MB')
old=[f for f in os.listdir(O) if f.endswith('.mp3') and f[:-4] not in ix['size']]
print('文件',len(ix['size'])+1,'总计MB',round(sum(ix['size'].values())/1e6,1),'索引KB',os.path.getsize(O+'/index.json')//1024,'用不到的旧包',len(old))
json.dump(old,open(V+'/oldpacks.json','w'))
all_=sum(os.path.getsize(os.path.join(d,f)) for d,_,l in os.walk(W) for f in l if f not in old)
if os.path.abspath(O).startswith(os.path.abspath(W)): print('整个页面',round(all_/1e6,1),'MB，离上限还有',round((MAX-all_)/1e6,1),'MB')
