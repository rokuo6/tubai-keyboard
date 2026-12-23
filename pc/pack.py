"""打电脑版的压缩包：python3 pack.py 小狼毫安装包 输出.zip（先跑 node build.js 和 bash pet/build.sh）"""
import sys,os,zipfile,hashlib,re
D=os.path.dirname(os.path.abspath(__file__));exe,out=sys.argv[1:3];top='tubai-pc/'
sha=hashlib.sha256(open(exe,'rb').read()).hexdigest().upper();ver=re.search(rb'0\.\d+\.\d+',os.path.basename(exe).encode())
z=zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9)
for f in('install.bat','说明.txt'):z.write(f'{D}/win/{f}',top+f)
z.writestr(top+'files/install.ps1',open(f'{D}/win/install.ps1','rb').read().replace(b'@SHA@',sha.encode()))
z.write(exe,top+'files/'+os.path.basename(exe));z.write(sys.argv[3] if len(sys.argv)>3 else f'{D}/../来源和许可.md',top+'来源和许可.md')
z.write(f'{D}/../web/data/licenses.txt',top+'files/licenses.txt')
P=D+'/pet/';z.write(P+'TubaiPet.exe',top+'files/pet/TubaiPet.exe');z.write(P+'字体许可.txt',top+'files/pet/字体许可.txt')
for f in sorted(os.listdir(P+'data')):z.write(P+'data/'+f,top+'files/pet/data/'+f)
for r,_,fs in os.walk(D+'/rime'):
    for f in fs:
        if f!='tubai_user.txt':p=os.path.join(r,f);z.write(p,top+'files/rime/'+os.path.relpath(p,D+'/rime').replace(os.sep,'/'))
z.close();print(out,os.path.getsize(out)//1024//1024,'MB')
