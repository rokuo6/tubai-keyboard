"""兔白要用的数据：像素字、兔子的像素、词库、手写字形 → data/。先跑 node ../build.js。兔子的样子直接改 sprite.txt
用法 python3 mkdata.py DotGothic16.ttf fusion-pixel-12px-proportional-sc.woff"""
import sys,os,struct,json,re,shutil
from PIL import Image,ImageDraw,ImageFont
D=os.path.dirname(os.path.abspath(__file__));O=D+'/data/';W=D+'/../../web/data/';L=D+'/../rime/lua/tubai/';os.makedirs(O,exist_ok=True)
words=open(L+'words.txt',encoding='utf8').read()
def bake(path,size,cells,want):
    """每个字：码位 宽度 然后 cells 行，每行 16 位"""
    f=ImageFont.truetype(path,size);asc=f.getmetrics()[0];miss=f.getmask('\ue123','1').getbbox(),bytes(f.getmask('\ue123','1'));out=[]
    top=min(f.getbbox(c,anchor='ls')[1] for c in '漢愛鬱語國');base=-top
    for ch in sorted(want):
        m=f.getmask(ch,'1')
        if ch not in' \u3000' and(m.getbbox() is None or(m.getbbox(),bytes(m))==miss):continue
        im=Image.new('1',(16,cells));d=ImageDraw.Draw(im);d.fontmode='1';d.text((0,base+(cells-size)//2),ch,font=f,fill=1,anchor='ls')
        rows=[sum((im.getpixel((x,y))>0)<<(15-x) for x in range(16)) for y in range(cells)]
        out.append((ord(ch),min(16,round(f.getlength(ch))),rows))
    b=struct.pack('<HHI',size,cells,len(out))
    for c,w,r in out:b+=struct.pack('<HH%dH'%cells,c,w,*r)
    print(os.path.basename(path),len(out),'字',len(b));return b
base=set(map(chr,range(32,127)))|set(map(chr,range(0x3000,0x30ff)))|set('！？（）〜～、。…：；，·・「」％＋－＝')|set(words)-set('\n\t')
base={c for c in base if ord(c)<65536}
open(O+'font.bin','wb').write(bake(sys.argv[1],16,18,base)+bake(sys.argv[2],12,14,base))
shutil.copy(D+'/sprite.txt',O);shutil.copy(L+'words.txt',O);shutil.copy(L+'en.txt',O);shutil.copy(W+'hand.txt',O)
with open(O+'kanji.txt','w',encoding='utf8')as f: # 字 简体 音读 训读
    for l in open(W+'kanji.txt',encoding='utf8'):
        a=l.rstrip('\n').split('\t')
        if len(a)>5:f.write('\t'.join((a[0],a[2],a[4],a[5]))+'\n')
with open(O+'kao.txt','w',encoding='utf8')as f:
    for n,l in json.load(open(W+'kao.json',encoding='utf8')):f.write('#'+n+'\n'+'\n'.join(l)+'\n')
t=open(L+'tables.lua',encoding='utf8').read();r=re.search(r'roma\s*=\s*\{(.*?)\}\s*\}',t,re.S).group(1)
with open(O+'roma.txt','w',encoding='utf8')as f:
    for a,b in re.findall(r"\{\s*['\"]([a-z'-]+)['\"]\s*,\s*['\"]([^'\"]+)['\"]",r):f.write(a+'\t'+b+'\n')
print({n:os.path.getsize(O+n) for n in os.listdir(O)})
j=json.load(open(W+'rates.json',encoding='utf8'))
open(O+'rates.txt','w').write(j['d']+'\n'+'\n'.join(f'{k}\t{v}' for k,v in j['r'].items())+'\n')
