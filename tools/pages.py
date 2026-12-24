"""打出放在 GitHub 上、打开就能玩的网页版。
用法：python3 pages.py <录音目录> <输出目录>
做的事：抄一份 web/，换掉首页里只给别处用的标记，加上图标和「添加到主屏幕」要的说明。"""
import json,os,shutil,sys
from PIL import Image
D=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));W=D+'/web';V,O=sys.argv[1:3]
SKIP={'native.js','ime.js','index.html','voice'}       # 前两个只在安装包里用
if os.path.exists(O+'/index.html') and not os.path.exists(O+'/.nojekyll'):sys.exit('输出目录里有别的东西：'+O)
os.makedirs(O,exist_ok=True)
for f in os.listdir(W):
    if f in SKIP or f.startswith('.'):continue
    (shutil.copytree if os.path.isdir(W+'/'+f) else shutil.copy)(W+'/'+f,O+'/'+f,**({'dirs_exist_ok':True} if os.path.isdir(W+'/'+f) else {}))
shutil.copytree(V,O+'/voice',dirs_exist_ok=True)
T='兔白日语键盘';X='打字顺便学日语。不会读的汉字打中文拼音就出来，上面标着读音。网页版不用安装，打开就能试。'
s=open(W+'/index.html',encoding='utf-8').read().split('\n')
s=[l for l in s if 'claude:search' not in l];i=next(k for k,l in enumerate(s) if l.startswith('<title>'))
s[i+1:i+1]=[f'<meta name="description" content="{X}">',f'<meta property="og:title" content="{T}">',f'<meta property="og:description" content="{X}">',
 '<link rel="icon" href="icon-192.png">','<link rel="apple-touch-icon" href="icon-180.png">','<link rel="manifest" href="app.webmanifest">',
 f'<meta name="apple-mobile-web-app-title" content="{T}">','<meta name="theme-color" content="#ffffff">','<script>window.TUBAI_WEB=1</script>']
open(O+'/index.html','w',encoding='utf-8').write('\n'.join(s))
# 图标四周多留的是给安卓裁圆角用的，这里只取中间
h=Image.open(D+'/android/art/icon-src.png').convert('RGB');n=h.width;m=round(n*.13);h=h.crop((m,m,n-m,n-m))
for k in(180,192,512):h.resize((k,k),Image.LANCZOS).save(f'{O}/icon-{k}.png',optimize=True)
json.dump({'name':T,'short_name':T,'description':X,'lang':'zh-CN','start_url':'./','scope':'./','display':'standalone','background_color':'#ffffff','theme_color':'#ffffff',
 'icons':[{'src':f'icon-{k}.png','sizes':f'{k}x{k}','type':'image/png'} for k in(192,512)]},open(O+'/app.webmanifest','w',encoding='utf-8'),ensure_ascii=False,indent=1)
open(O+'/.nojekyll','w').close()                       # 原样放出去，不要再加工
b=sum(os.path.getsize(os.path.join(r,f)) for r,_,l in os.walk(O) if '/.git' not in r for f in l);print('网页版',round(b/2**20,1),'MB')
