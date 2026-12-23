"""图标：直接从原画上裁一块，不抠图、不改颜色，底色就是画里的米色。
用法：python3 icon.py [原画.png]。给了原画就重新裁一份 art/icon-src.png，不给就用裁好的。
安卓的自适应图标一共 108 格，中间 72 格一定看得到，四周留给手机裁成圆的或者方的。"""
import os,sys
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__));P=D+'/art/icon-src.png'
CX,CY,R=1188,648,608          # 原画（2480×3508）上的中心点，和往四边各裁多少
if len(sys.argv)>1:Image.open(sys.argv[1]).convert('RGB').crop((CX-R,CY-R,CX+R,CY+R)).save(P,optimize=True)
h=Image.open(P)
for d,s in(('xhdpi',216),('xxhdpi',324),('xxxhdpi',432)):h.resize((s,s),Image.LANCZOS).save(f'{D}/res/mipmap-{d}/ic_fg.png',optimize=True)
