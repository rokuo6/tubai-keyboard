'use strict';
/* 手写识别，全在手机里算。两步：
   1 方向格子：把笔画按「在哪个位置、往哪个方向」记成一张表，和一万多个字比，不怕笔顺不对、连笔；
   2 前 80 名再按笔顺逐点对齐，把长得像的分开。
   字形数据：KanjiVG、Make Me a Hanzi、Tegaki/Tomoe。 */
const HW=(()=>{
  const G=7,DIR=8,DIM=G*G*DIR,NP=40;
  let N=0,chars=[],F=null,cnt=null,set=null,lev=null,src=null,fo=null,com=null;

  /* 归一：长边铺满，短边只拉开一半，这样「一」「日」「口」还分得出来 */
  function norm(st){
    let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const s of st)for(const [x,y] of s){if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}
    const w=c-a,h=d-b,m=Math.max(w,h,1e-3),kx=w/m<.04?0:Math.sqrt(w/m)/w,ky=h/m<.04?0:Math.sqrt(h/m)/h,cx=(a+c)/2,cy=(b+d)/2;
    return st.map(s=>s.map(([x,y])=>[.5+(x-cx)*(kx||1/m),.5+(y-cy)*(ky||1/m)]));
  }
  function feat(st,out,o){
    for(const s of st){
      if(s.length===1||(s.length===2&&s[0][0]===s[1][0]&&s[0][1]===s[1][1])){/* 一个点 */const[x,y]=s[0];splat(out,o,x,y,1.5*Math.PI/4,.06);continue}
      for(let i=1;i<s.length;i++){
        const[x0,y0]=s[i-1],[x1,y1]=s[i],dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy);if(L<1e-4)continue;
        const n=Math.max(1,Math.ceil(L*24)),A=Math.atan2(dy,dx);for(let k=0;k<n;k++){const t=(k+.5)/n;splat(out,o,x0+dx*t,y0+dy*t,A,L/n)}
      }
    }
    let q=0;for(let i=0;i<DIM;i++){const v=Math.sqrt(out[o+i]);out[o+i]=v;q+=v*v}q=1/Math.sqrt(q||1);for(let i=0;i<DIM;i++)out[o+i]*=q;
  }
  function splat(F,o,x,y,A,w){
    const gx=Math.max(0,Math.min(G-1.001,x*(G-1))),gy=Math.max(0,Math.min(G-1.001,y*(G-1))),i=gx|0,j=gy|0,fx=gx-i,fy=gy-j;
    let d=A/(Math.PI/4);if(d<0)d+=DIR;const e=Math.floor(d),fd=d-e,d0=e%DIR,d1=(e+1)%DIR;
    for(const[p,q,z]of[[i,j,(1-fx)*(1-fy)],[i+1,j,fx*(1-fy)],[i,j+1,(1-fx)*fy],[i+1,j+1,fx*fy]]){const b=o+(q*G+p)*DIR;F[b+d0]+=w*z*(1-fd);F[b+d1]+=w*z*fd}
  }
  /* 整个字按书写顺序取 NP 个点：x y 方向。笔和笔之间的空走也算一点路，连笔时才对得上 */
  function trace(st,out,o){
    const P=[];let T=0;
    st.forEach((s,k)=>{if(k){const a=st[k-1][st[k-1].length-1],b=s[0],l=Math.hypot(b[0]-a[0],b[1]-a[1])*.35;P.push([a,b,l,1]);T+=l}for(let i=1;i<s.length;i++){const l=Math.hypot(s[i][0]-s[i-1][0],s[i][1]-s[i-1][1]);P.push([s[i-1],s[i],l,0]);T+=l}});
    if(!P.length||T<1e-4){for(let i=0;i<NP;i++)out.set([.5,.5,0,0],o+i*4);return}
    let j=0,acc=0;for(let i=0;i<NP;i++){const t=T*(i+.5)/NP;while(j<P.length-1&&acc+P[j][2]<t)acc+=P[j++][2];const[a,b,l,up]=P[j],f=l?Math.min(1,(t-acc)/l):0,L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,w=up?.12:.3;
      out[o+i*4]=a[0]+(b[0]-a[0])*f;out[o+i*4+1]=a[1]+(b[1]-a[1])*f;out[o+i*4+2]=(b[0]-a[0])/L*w;out[o+i*4+3]=(b[1]-a[1])/L*w}
  }
  const R=6,D0=new Float32Array(NP+2),D1=new Float32Array(NP+2);
  function dtw(q,seq){
    let a=D0,b=D1;a.fill(1e9);a[0]=0;
    for(let i=1;i<=NP;i++){
      b.fill(1e9);const k=(i-1)*4,x=q[k],y=q[k+1],u=q[k+2],v=q[k+3];
      for(let j=Math.max(1,i-R),e=Math.min(NP,i+R);j<=e;j++){const m=(j-1)*4,p=x-seq[m],r=y-seq[m+1],s=u-seq[m+2],t=v-seq[m+3],c=Math.sqrt(p*p+r*r+s*s+t*t);let z=a[j-1];if(a[j]+.02<z)z=a[j]+.02;if(b[j-1]+.02<z)z=b[j-1]+.02;b[j]=z+c}
      const t=a;a=b;b=t}
    return a[NP]/NP;
  }
  /* 每个点两个字符，笔和笔用空格隔开 */
  const dec=s=>s.split(' ').map(p=>{const o=[];for(let i=0;i<p.length;i+=2)o.push([p.charCodeAt(i)-48,p.charCodeAt(i+1)-48]);return o});
  const enc=(st,k)=>st.map(s=>s.map(([x,y])=>String.fromCharCode(48+Math.round(x*k),48+Math.round(y*k))).join('')).join(' ');
  /* 字母来自字体，笔画方向不可靠：正反两个方向各算一半 */
  const fold=(a,o)=>{let q=0;for(let i=0;i<DIM;i+=DIR)for(let k=0;k<4;k++){const v=Math.hypot(a[o+i+k],a[o+i+k+4])*.7071;a[o+i+k]=a[o+i+k+4]=v;q+=2*v*v}q=1/Math.sqrt(q||1);for(let i=0;i<DIM;i++)a[o+i]*=q};
  const LET=64;
  function load(text){
    const L=text.split('\n').filter(Boolean);N=L.length;chars=new Array(N);set=new Uint8Array(N);cnt=new Uint8Array(N);lev=new Uint8Array(N);F=new Uint8Array(N*DIM);src=new Array(N);fo=null;
    const t=new Float32Array(DIM);let m=0;for(const l of L)if(+l.split('\t')[1]&LET)m++;fo={F:new Uint8Array(m*DIM),i:new Int32Array(m)};let z=0;const cl=[];lv=new Uint8Array(N);
    for(let i=0;i<N;i++){const[c,g,v,s]=L[i].split('\t');chars[i]=c;set[i]=+g;lev[i]=+v[0]*4+ +v[1];src[i]=s;const st=norm(dec(s));cnt[i]=st.length;t.fill(0);feat(st,t,0);for(let k=0;k<DIM;k++)F[i*DIM+k]=Math.min(255,t[k]*Q+.5);
      lv[i]=set[i]===1?+v[1]:set[i]===2?+v[0]:Math.min(+v[0],+v[1]);if(!(set[i]&LET)&&lv[i]<3)cl.push(i);
      if(set[i]&LET){fold(t,0);fo.i[z]=i;for(let k=0;k<DIM;k++)fo.F[z*DIM+k]=Math.min(255,t[k]*Q+.5);z++}}
    com=Int32Array.from(cl);return N;
  }
  let lv=null;const Q=400,tr=new Float32Array(NP*4);
  /* mask：1 中文汉字 2 日文汉字 4 假名 16 数字 32 标点 64 字母数字；加 128 是中日一起认，两边哪边常用就按哪边算 */
  function rec(ink,mask=23,want=12,rare=0){
    const st=norm(ink.filter(s=>s.length));if(!st.length)return[];const q=new Float32Array(DIM),t=new Float32Array(NP*4),en=mask===LET;feat(st,q,0);if(en)fold(q,0);else trace(st,t,0);
    const A=en?fo.F:F,few=!en&&rare>0,M=en?fo.i.length:few?com.length:N,K=en?260:few?45:90,n=st.length,lz=mask&2?2:0,all=(mask&3)===3&&mask&128,L=i=>all?lv[i]:lev[i]>>lz&3;let top=[],lo=-1;
    for(let j=0;j<M;j++){const i=few?com[j]:j;if(!en&&!(set[i]&mask))continue;let d=0;for(let k=0,o=i*DIM;k<DIM;k+=8)d+=q[k]*A[o+k]+q[k+1]*A[o+k+1]+q[k+2]*A[o+k+2]+q[k+3]*A[o+k+3]+q[k+4]*A[o+k+4]+q[k+5]*A[o+k+5]+q[k+6]*A[o+k+6]+q[k+7]*A[o+k+7];
      if(top.length<K||d>lo){top.push([d/Q,en?fo.i[i]:i]);if(top.length>=K*3){top.sort((a,b)=>b[0]-a[0]);top.length=K;lo=top[K-1][0]*Q}}}
    top.sort((a,b)=>b[0]-a[0]);top.length=Math.min(K,top.length);
    for(const x of top){const i=x[1];if(en){x[2]=1-x[0];continue}
      trace(norm(dec(src[i])),tr,0);const dn=Math.abs(cnt[i]-n)/Math.max(cnt[i],n);x[2]=1-x[0]+Math.min(.22,dtw(t,tr))+dn*.08+L(i)*PRI}
    top.sort((a,b)=>a[2]-b[2]);
    const seen=new Set(),out=[];for(const x of top){const c=chars[x[1]];if(seen.has(c))continue;seen.add(c);out.push([c,x[2],x[1]]);if(out.length>=want)break}
    /* 第三个数：不管笔画方向有多像，用来和字母那一路比（字母的字形没有笔顺） */
    if(!en){const g=new Float32Array(DIM);fold(q,0);for(const x of out){const o=x[2]*DIM;for(let k=0;k<DIM;k++)g[k]=F[o+k]/Q;fold(g,0);let d=0;for(let k=0;k<DIM;k++)d+=g[k]*q[k];x[2]=x[1]*.2+(1-d)*.8}}
    return out;
  }
  let PRI=.012;/* 一次写好几个字时，切出来的每一块只和常用字比，快一倍多 */
  const bb=l=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const s of l)for(const[x,y]of s){if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y}return[a,b,c,d]};
  /* 手指划出来的点又密又抖，先把多余的点去掉，只留拐弯 */
  function slim(s,e){
    if(s.length<3)return s;const keep=new Uint8Array(s.length);keep[0]=keep[s.length-1]=1;const q=[[0,s.length-1]];
    while(q.length){const[a,b]=q.pop();let m=0,k=-1;const[x0,y0]=s[a],dx=s[b][0]-x0,dy=s[b][1]-y0,L=dx*dx+dy*dy;for(let i=a+1;i<b;i++){const px=s[i][0]-x0,py=s[i][1]-y0,t=L?Math.max(0,Math.min(1,(px*dx+py*dy)/L)):0,d=Math.hypot(px-t*dx,py-t*dy);if(d>m){m=d;k=i}}if(m>e){keep[k]=1;q.push([a,k],[k,b])}}
    return s.filter((_,i)=>keep[i]);
  }
  /* 一次写了好几个字：只在「左边写完了、右边才开始」的地方切，再挑总分最好的切法。返回 [字串,每个字平均分] */
  const memo=new Map();
  function line(ink,mask){
    const en=mask===LET;let st=ink.filter(s=>s.length);if(!st.length)return[];{const z=bb(st),e=Math.max(z[2]-z[0],z[3]-z[1])*.012;st=st.map(s=>slim(s,e))}const B=bb(st),H=Math.max(B[3]-B[1],(B[2]-B[0])*.12,1);
    /* 中文和日语：整个差不多一个方块那么宽，就是一个字，不拆成偏旁 */
    const wide=(B[2]-B[0])/Math.max(1,B[3]-B[1]);if(!en&&(wide<1.45||st.length<2))return rec(st,mask,14);
    /* 后补的点和横（i 的点、t 的横）放回它那个字母旁边 */
    if(en){const o=[];for(const s of st){const b=bb([s]),m=(b[0]+b[2])/2;let k=o.length;const right=Math.max(-1e9,...o.map(x=>x.b[2]));if(m<right-H*.1){let best=1e9;o.forEach((x,i)=>{const e=Math.max(0,x.b[0]-m,m-x.b[2])+Math.abs((x.b[0]+x.b[2])/2-m)*.3;if(e<best){best=e;k=i+1}})}o.splice(k,0,{s,b})}st=o.map(x=>x.s)}
    const n=st.length,b1=st.map(s=>bb([s])),cuts=[0],tol=(en?.32:.06)*H;
    for(let i=1;i<n;i++){let l=-1e9,r=1e9;for(let k=0;k<i;k++)l=Math.max(l,b1[k][2]);for(let k=i;k<n;k++)r=Math.min(r,b1[k][0]);if(l-r<tol)cuts.push(i)}cuts.push(n);
    const m=cuts.length;const best=Array.from({length:m},()=>[]);best[0]=[['',0,0,1,0,0]];const tot=new Array(m).fill(0);
    for(let j=1;j<m;j++){
      const all=[];
      for(let i=Math.max(0,j-(en?4:6));i<j;i++){
        if(!best[i].length||cuts[j]-cuts[i]>(en?5:30))continue;const g=st.slice(cuts[i],cuts[j]),q=bb(g),w=q[2]-q[0],h=q[3]-q[1];if(i||j<m-1){if(w>H*(en?1.5:1.55))continue}
        const key=mask+'|'+g.map(s=>s.length+','+s[0][0].toFixed(0)+','+s[0][1].toFixed(0)).join(';');let r=memo.get(key);if(!r){r=rec(g,mask,en?18:6,en||cuts[i]===0&&cuts[j]===n?0:.05);if(memo.size>400)memo.clear();memo.set(key,r)}
        /* 中间空得太开，多半是两个字 */
        let gap=en?-1:0;for(let k=i+1;k<j;k++){let l=-1e9,z=1e9;for(let a=cuts[i];a<cuts[k];a++)l=Math.max(l,b1[a][2]);for(let a=cuts[k];a<cuts[j];a++)z=Math.min(z,b1[a][0]);gap=Math.max(gap,(z-l)/H)}
        /* 按墨水的长短算分量，不然会把好几个字母并成一个 m */
        let L=Math.sqrt(g.length)*1.2+.6;if(en){L=.35;for(const s of g)for(let k=1;k<s.length;k++)L+=Math.hypot(s[k][0]-s[k-1][0],s[k][1]-s[k-1][1])/H}
        /* 一格太窄，多半是把一个字拆开了 */const pit=en||(!i&&j===m-1)?0:Math.max(0,.72-((j<m-1?Math.min(...b1.slice(cuts[j]).map(b=>b[0])):q[2])-q[0])/H)*.45;
        const gp=pit+(en?(gap>-.06?.07+Math.max(0,gap)*.9:0):Math.max(0,gap-.1)*.5);tot[j]=Math.max(tot[j],tot[i]+L);for(const[c,x,z]of r)for(const p of best[i]){let y=x;if(en)y+=tall(c,h/H,(q[1]-B[1])/H,!p[0]);const t=p[0]+c;all.push([t,p[1]+(y+gp)*L+(en?.02:.09),p[2]+1,p[3]&&en&&EN&&EN.p.has(t.toLowerCase())?1:0,p[4]+L,p[5]+(z+gp)*L])}
      }
      all.sort((a,b)=>a[1]-b[1]);const s=new Set();const u=all.filter(x=>!s.has(x[0])&&s.add(x[0]));best[j]=en&&EN?[...u.filter(x=>x[3]).slice(0,120),...u.filter(x=>!x[3]).slice(0,20)]:u.slice(0,en?60:16);
    }
    if(en){const W=Math.max(1,tot[m-1]);return best[m-1].map(([t,c,k])=>{const r=EN&&k>1?EN.w.get(t.toLowerCase()):undefined;return[t,c/W-(r!==undefined?.05-Math.min(.035,r/5e5):0)+(/\d/.test(t)&&/\D/.test(t)?.05:0)+(/.[A-Z]/.test(t)&&/[a-z]/.test(t)?.03:0)]}).sort((a,b)=>a[1]-b[1])}
    /* 第三个数按墨水多少平均，也是和字母比用的 */
    return best[m-1].map(([t,,k,,l,z],i)=>[t,best[m-1][i][1]/k,z/l]);
  }
  /* 中日英一起认。两路分数的口径不一样，这里把字母那路折算过去：字太挤、笔画太多、不是词，都不像英文。
     已经很像一个英文词了，就不用再认汉字 */
  function both(ink,tiny){
    const st=ink.filter(s=>s.length);if(!st.length)return{c:[],e:[]};const b=bb(st),w=(b[2]-b[0])/Math.max(1,b[3]-b[1]),n=st.length;
    const e=tiny||w<1.45&&n>9?[]:line(ink,LET).slice(0,14).map(([t,s])=>{const k=t.length;let y=s;if(k>1)y+=Math.max(0,.42-w/k)*.6+Math.max(0,n/k-1.8)*.12+(EN&&EN.w.has(t.toLowerCase())?0:.08)+(/.[A-Z]/.test(t)&&/[a-z]/.test(t)?.05:0);return[t,y,s]}).sort((a,b)=>a[1]-b[1]);
    const x=e[0],sure=x&&x[0].length>2&&w>1.2&&x[2]<.15&&x[1]<.19;
    return{e,c:sure?[]:line(ink,151|(tiny?32:0))};
  }
  /* 英文词典：边切边查，切出来像词的优先 */
  let EN=null;const words=t=>{EN={w:new Map(),p:new Set()};t.split('\n').forEach((w,i)=>{w=w.toLowerCase();if(!EN.w.has(w))EN.w.set(w,i);for(let k=1;k<=w.length;k++)EN.p.add(w.slice(0,k))})};
  /* 大小写长得一样的，看高矮 */
  function tall(c,h,top,first){if(/[cosvwxzu]/.test(c))return h>.85&&top<.1?.012:0;if(/[COSVWXZU]/.test(c))return h>.7?(first?.004:.02):.05;if(/[A-Z]/.test(c))return first?.01:.035;if(/[0-9]/.test(c))return .03;return 0}
  return{load,words,rec,line,both,enc,dec,norm,size:()=>N,pri:v=>{PRI=v}};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=HW;
else if(typeof self!=='undefined'&&self.importScripts){
  let ready=null,dict=null;const get=f=>fetch('data/'+f).then(r=>{if(!r.ok)throw new Error(f+' '+r.status);return r.text()});
  onmessage=async e=>{const{id,fn,args}=e.data;try{
    if(!ready)ready=get('hand.txt').then(HW.load);try{await ready}catch(x){ready=null;throw x}
    if(fn==='both'||fn==='load'){if(!dict)dict=get('en.txt').then(HW.words);try{await dict}catch(x){dict=null}}
    postMessage({id,r:fn==='load'?HW.size():HW[fn](...args)})}catch(x){postMessage({id,err:String(x&&x.message||x)})}};
}
