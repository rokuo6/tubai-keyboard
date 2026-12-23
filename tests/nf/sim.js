/* 手抖模拟：每一下按的位置加上随机偏差，看打出来对不对。sim.js zh|ja 抖动(键宽的倍数) 位置 1/0 */
const {E,up}=require('./z.js');const fs=require('fs');const [,,L,SD,NEAR]=process.argv,sd=+SD;
let sr=4321;const R=()=>(sr=(sr*1103515245+12345)&0x7fffffff)/0x7fffffff,G=()=>Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.283*R());
/* 手机上键的位置：宽 1，高约 1.35 */
const POS={};[['qwertyuiop',0],['asdfghjkl',L==='ja'?0:.5],['zxcvbnm',1.45]].forEach(([r,o],y)=>[...r].forEach((c,x)=>POS[c]=[(L==='ja'&&y===1?.95:1)*(x+.5)+o,y*1.35]));if(L==='ja')POS['-']=[9.5,1.35];
const tap=c=>{const [x,y]=POS[c]||[0,0],px=x+G()*sd,py=y+G()*sd;const l=Object.entries(POS).map(([k,[a,b]])=>[k,Math.max(Math.abs(px-a),0),(px-a)**2+((py-b)/1.15)**2,Math.max(Math.abs(px-a)/.5,Math.abs(py-b)/.675)]).sort((a,b)=>a[3]-b[3]);const h=l[0];
  const nr=l.slice(1).filter(k=>k[2]<2.6).map(k=>[k[0],Math.max(0,(k[2]-h[2])*3)]).sort((a,b)=>a[1]-b[1]).slice(0,5).map(([k,v])=>[k,Math.min(3,v)-1.2]);return[h[0],nr]};
up().then(()=>{
  let S=[];
  if(L==='zh'){for(const l of fs.readFileSync('/home/user/kana-ime/tools/zh_chat.txt','utf8').split('\n'))if(/^[AB] /.test(l))S.push(...l.slice(2).split(' ').filter(w=>[...w].length>1));const J=[];for(let i=0;i+1<S.length;i+=5)J.push(S[i]+S[i+1]);S=S.concat(J);
    S=S.map(t=>{const p=E.fullPY([{s:t,r:''}]);return p&&[p.join(''),t]}).filter(Boolean)}
  else{S=E.D.deck.filter(d=>d.lv>=3&&/^[ぁ-んー]+$/.test(d.r)&&d.r.length>1).filter((_,i)=>i%6===0).map(d=>[E.howToType(d.r).map(x=>x.t).join(''),d.w]).concat('kyouhaiitenkidesune ashitagakkouniikimasu nihongowobenkyoushiteimasu issyonitabemasyou nanjiniaimasuka tottemotanoshikatta ohayougozaimasu arigatougozaimasu wakarimashita daijoubudesu sumimasen ganbattekudasai onakagasuita mouneru otsukaresamadesu'.split(' ').map(x=>[x,'']))}
  const conv=(r,o)=>E.API[L](r,o);const st={n:0,clean0:0,err:0,h1:0,h4:0,rd:0,old1:0,old4:0,cn:0,cbad:0};let ms=0,mx=0;const ex=[],cx=[];
  const t0=Date.now();
  for(let i=0;S.length&&Date.now()-t0<42000;i++){const [r,t]=S[Math.floor(R()*S.length)],c0=conv(r,{noslip:1}).c[0].t,want=c0;st.n++;
    const a=[...r].map(tap),x=a.map(z=>z[0]).join(''),near=+NEAR?a.map(z=>z[1]):undefined,q=performance.now(),y=conv(x,{near});const d=performance.now()-q;ms+=d;mx=Math.max(mx,d);
    if(x===r){st.cn++;if(y.c[0].t!==want){st.cbad++;cx.push(r+':'+want+'→'+y.c[0].t)}continue}
    st.err++;const o=conv(x,{noslip:1}).c.map(c=>c.t).slice(0,4),k=y.c.findIndex(c=>c.t===want);if(o[0]===want)st.old1++;if(o.includes(want))st.old4++;if(k===0)st.h1++;if(k>=0&&k<4)st.h4++;if(k>=0&&k<4||(y.rd||[]).some(z=>z[1].replace(/'/g,'')===r||conv(z[1],{noslip:1}).c[0]?.t===want))st.rd++;else if(ex.length<9)ex.push(r+'≠'+x+' '+y.c.slice(0,3).map(c=>c.t))}
  const P=(a,b)=>(100*a/Math.max(1,b)).toFixed(1)+'%';console.log(L,'抖',SD,+NEAR?'带位置':'不带位置','| 打',st.n,'按错',P(st.err,st.n),'| 以前：第一个对',P(st.old1,st.err),'前四',P(st.old4,st.err),'| 现在：第一个对',P(st.h1,st.err),'前四',P(st.h4,st.err),'加读音',P(st.rd,st.err),'| 没按错却被改',P(st.cbad,st.cn),cx.slice(0,6).join(' '),'| 平均',(ms/st.n).toFixed(1),'最慢',mx.toFixed(0)+'ms\n   没救回：',ex.join('  '))});
