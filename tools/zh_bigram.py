"""中文「前一个词 → 后一个词」的搭配表。
来源：libime 的 lm_sc.arpa（LGPL-2.1+，https://github.com/fcitx/libime）。
用法：python3 -I zh_bigram.py lm_sc.arpa ../web/data 保留多少对 [输出文件名]
输出 zh2.txt，一行一个前词：前词\t没列出来的要多贵(1 个字符)后词1+字符后词2+字符…
字符：0-z 是比平时更常见（一格 0.1 个 log10），A-Z 是比平时更少见。前词 ^ 是句首（用逗号句号后面的词算）
"""
import sys,re,collections
A,W,N=sys.argv[1],sys.argv[2],int(sys.argv[3]);OUT=sys.argv[4] if len(sys.argv)>4 else W+'/zh2.txt'
voc=set()
for l in open(W+'/zh.txt',encoding='utf-8'):
    for x in l.rstrip('\n').split('\t')[1].split(' '): voc.add(re.sub('[0-9a-z]+$','',x))
uni={};bo={};bi=[];sec=0
for l in open(A,encoding='utf-8'):
    if l[0]=='\\':
        sec={'\\1-':1,'\\2-':2}.get(l[:3],0)
        if l[:3]=='\\3-': break
        continue
    p=l.rstrip('\n').split('\t')
    if len(p)<2: continue
    if sec==1: uni[p[1]]=float(p[0]); bo[p[1]]=float(p[2]) if len(p)>2 else 0
    elif sec==2:
        a,b=p[1].split(' ')
        if a=='，': a='^'
        elif a not in voc: continue
        if b in voc:
            la=uni.get(a,-7) if a!='^' else uni['，']; lb=uni.get(b,-7); c=float(p[0]); g=c-lb
            if abs(g)>=.15: bi.append((10**(la+max(c,lb))*abs(g),g,a,b))
bi.sort(reverse=True); print('候选',len(bi)); bi=bi[:N]
D='0123456789abcdefghijklmnopqrstuvwxyz';U='ABCDEFGHIJKLMNOPQRSTUVWXYZ'
o=collections.defaultdict(list)
for j,g,a,b in bi: o[a].append((b,D[min(35,round(g*10))] if g>0 else U[min(25,round(-g*10)-1)]))
bo['^']=bo['，']
t='\n'.join(a+'\t'+D[min(35,max(0,round(-bo[a]*20)))]+''.join(b+c for b,c in v) for a,v in sorted(o.items()))
open(OUT,'w',encoding='utf-8').write(t); print(len(bi),'对',len(o),'个前词',len(t.encode()),'字节')
for k in ['我','喜欢','^','不','的']: print(k,bo[k],' '.join(b+c for b,c in o[k][:22]))
