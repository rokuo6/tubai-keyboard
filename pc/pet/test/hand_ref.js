// 造一批潦草的笔画，并写出手机版的结果。node hand_ref.js 输出目录
const fs=require('fs'),HW=require('../../../web/hand.js'),D=__dirname+'/../../../web/data/',O=process.argv[2]+'/';
HW.load(fs.readFileSync(D+'hand.txt','utf8'));HW.words(fs.readFileSync(D+'en.txt','utf8'));
let seed=5;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;const L=fs.readFileSync(D+'hand.txt','utf8').split('\n').filter(Boolean).map(l=>l.split('\t'));
const mess=(st,ox=0)=>st.map(s=>s.map(([x,y])=>[+(x*3+ox+(rnd()-.5)*12).toFixed(1),+(y*3+(rnd()-.5)*12).toFixed(1)]));const I=[];
for(let i=0;i<160;i++)I.push(mess(HW.dec(L[rnd()*L.length|0][3])));
const cj=L.filter(l=>+l[1]&7&&l[2][0]<2),en=L.filter(l=>+l[1]===64&&/[a-z]/.test(l[0]));
for(let i=0;i<30;i++){const a=[];for(let k=0;k<2+i%2;k++)a.push(...mess(HW.dec(cj[rnd()*cj.length|0][3]),k*230));I.push(a)}
for(let i=0;i<30;i++){const a=[];for(let k=0;k<3+i%3;k++)a.push(...mess(HW.dec(en[rnd()*en.length|0][3]).map(s=>s.map(([x,y])=>[x*.6,y*.6])),k*95));I.push(a)}
fs.writeFileSync(O+'ink.txt',I.map(k=>k.map(s=>s.map(p=>p.join(',')).join(',')).join(';')).join('\n')+'\n');
fs.writeFileSync(O+'ref.txt',I.map(k=>{const{c,e}=HW.both(k);return c.slice(0,6).map(x=>x[0]+':'+x[1].toFixed(3)).join(' ')+(c.length?' ':'')+'|'+e.slice(0,4).map(x=>' '+x[0]+':'+x[1].toFixed(3)).join('')}).join('\n')+'\n');
