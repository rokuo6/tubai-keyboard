"""把合成的 mp3（24kHz 单声道，每帧 96 字节）调到差不多响。只改每帧的 global_gain，不重新编码。每一格 1.5 dB"""
import subprocess,json,os
import numpy as np
from concurrent.futures import ThreadPoolExecutor
RMS,PEAK=.085,.85
def frames(b):
    if len(b)%96 or any(b[i]!=0xff or b[i+1]&0xfe!=0xf2 for i in range(0,len(b),96)): return 0   # 只认 MPEG-2 Layer3
    return len(b)//96
def measure(files):
    """一批文件接起来一次解码，再按帧切开"""
    B=[open(f,'rb').read() for f in files];N=[frames(b) for b in B]
    raw=subprocess.run(['ffmpeg','-loglevel','error','-f','mp3','-i','-','-f','s16le','-ac','1','-ar','24000','-'],input=b''.join(b for b,n in zip(B,N) if n),capture_output=True).stdout
    a=np.frombuffer(raw,np.int16).astype(np.float32)/32768;o=0;r={}
    for f,b,n in zip(files,B,N):
        if not n: r[f]=[len(b),0];continue
        x=a[o:o+n*576];o+=n*576;w=x[:len(x)//480*480].reshape(-1,480)
        if not len(w): r[f]=[len(b),0];continue
        e=np.sqrt((w**2).mean(1));on=e>e.max()*.15;rms=float(np.sqrt((w[on]**2).mean())) if on.any() else 0;pk=float(np.abs(x).max())
        g=0 if rms<1e-4 else int(np.floor(4*np.log2(min(RMS/rms,PEAK/max(pk,1e-4)))+.5));r[f]=[len(b),max(-6,min(16,g))]
    return r
def tails(files,cache):
    """末尾有几帧是空白的（声音低于最响处 1.2%），留 2 帧收尾，返回可以剪掉的帧数。只剪尾巴，前面的帧互相有牵连，不动"""
    C=json.load(open(cache)) if os.path.exists(cache) else {}
    def one(fs):
        B=[open(f,'rb').read() for f in fs];N=[frames(b) for b in B];r={}
        raw=subprocess.run(['ffmpeg','-loglevel','error','-f','mp3','-i','-','-f','s16le','-ac','1','-ar','24000','-'],input=b''.join(b for b,n in zip(B,N) if n),capture_output=True).stdout
        a=np.abs(np.frombuffer(raw,np.int16).astype(np.float32));o=0
        for f,b,n in zip(fs,B,N):
            x=a[o:o+n*576].reshape(-1,576).max(1) if n else [];o+=n*576
            r[f]=[len(b),max(0,int(n-1-np.nonzero(x>=x.max()*.012)[0][-1]-2)) if len(x)==n and n else 0]
        return r
    todo=[f for f in files if f not in C or C[f][0]!=os.path.getsize(f)]
    with ThreadPoolExecutor(4) as ex:
        for r in ex.map(one,[todo[i:i+300] for i in range(0,len(todo),300)]): C.update(r)
    if todo: json.dump(C,open(cache,'w'))
    return C
def gains(files,cache):
    C=json.load(open(cache)) if os.path.exists(cache) else {}
    todo=[f for f in files if f not in C or C[f][0]!=os.path.getsize(f)]
    with ThreadPoolExecutor(4) as ex:
        for r in ex.map(measure,[todo[i:i+300] for i in range(0,len(todo),300)]): C.update(r)
    if todo: json.dump(C,open(cache,'w'))
    return C
def apply(b,g):
    if not g or not frames(b): return b
    b=bytearray(b)
    for i in range(0,len(b),96):
        p=i+4+(0 if b[i+1]&1 else 2)          # 帧头 4 字节，后面是 side info；global_gain 在第 30–37 位
        v=(b[p+3]&3)<<6|b[p+4]>>2
        if not v: continue
        v=max(1,min(255,v+g));b[p+3]=b[p+3]&0xfc|v>>6;b[p+4]=(v&63)<<2|b[p+4]&3
    return bytes(b)
