"""给小安装包备一份素材：只带一个角色的录音，别的都一样。
用法：python3 lite.py <完整素材目录> <输出目录> [角色编号，默认 3 俊达萌]"""
import json,os,shutil,sys
A,O=sys.argv[1:3];K=sys.argv[3] if len(sys.argv)>3 else '3'
if os.path.exists(O):sys.exit('输出目录已经有了：'+O)
shutil.copytree(A,O,ignore=lambda d,l:[f for f in l if os.path.basename(d)=='voice' and f.endswith('.mp3') and not f.startswith(K+'-')])
p=O+'/voice/index.json';j=json.load(open(p,encoding='utf-8'));ok=lambda n:n.startswith(K+'-')
j={'lite':1,'size':{k:v for k,v in j['size'].items() if ok(k)},'h':{k:v for k,v in j.get('h',{}).items() if ok(k)},'lv':{K:j['lv'][K]},'p':{K:j['p'][K]}}
json.dump(j,open(p,'w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print('留下录音',len(j['size']),'个',round(sum(j['size'].values())/2**20,1),'MB')
