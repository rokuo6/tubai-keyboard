/* 手写识别率。node hand_eval.js 数据目录 哪一项(ja|zh|kana|en|word|multi|speed)
   ja/zh：字形只用印刷体来源（KanjiVG、MMAH），拿真人手写来考，再加潦草、连笔、笔顺乱。
   en/word：留出五套字体不进字形库，用它们来考。 */
const fs=require('fs'),HW=require('../web/hand.js');const S=process.argv[2]+'/',what=process.argv[3],M=+process.argv[4]||400;
const J=n=>JSON.parse(fs.readFileSync(S+n+'.json','utf8'));
let seed=7;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;const pick=(l,m=M)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=rnd()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,m)};
const mess=(st,j,o,z=1)=>{const sh=(rnd()-.5)*.25*z,sq=1+(rnd()-.5)*.4*z;let r=st.map(s=>{const ox=(rnd()-.5)*18*z,oy=(rnd()-.5)*18*z,k=1+(rnd()-.5)*.2*z;return s.map(([x,y])=>[(x*k+y*sh)*sq+ox+(rnd()-.5)*8*z,y*k+ox*.2+oy+(rnd()-.5)*8*z])});
  for(let i=0;i+1<r.length;i++)if(rnd()<o)[r[i],r[i+1]]=[r[i+1],r[i]];const q=[];for(const s of r){if(q.length&&rnd()<j)q[q.length-1].push(...s);else q.push([...s])}return q};
const file=fs.readFileSync(__dirname+'/../web/data/hand.txt','utf8');
const rep=(name,l,f)=>{let a=0,b=0,n=0,t=performance.now();const miss=[];for(const x of l){const[ok,r]=f(x);if(r[0]===ok)a++;else if(miss.length<14)miss.push(ok+'→'+r.slice(0,2).join('/'));if(r.includes(ok))b++;n++}console.log(name.padEnd(22),'第一个',(a/n*100).toFixed(1)+'%','前十',(b/n*100).toFixed(1)+'%',((performance.now()-t)/n).toFixed(1)+'ms',n+'个',miss.join(' '))};
const R=(st,m)=>HW.rec(st,m,10).map(x=>x[0]);
if(what==='ja'||what==='zh'){
  const real=J(what==='ja'?'tja':'tzh'),print=J(what==='ja'?'kvg':'mmah'),m=what==='ja'?2:1,lv={};for(const l of file.split('\n')){const a=l.split('\t');if(a[2])lv[a[0]]=a[2]}
  HW.load(Object.entries(print).filter(([c])=>/^[\u3400-\u9fff]$/.test(c)&&lv[c]).map(([c,s])=>`${c}\t${m}\t${lv[c]}\t${HW.enc(s,63/255)}`).join('\n'));
  const l=pick(Object.keys(real).filter(c=>print[c]&&lv[c]&&lv[c][m===2?0:1]<3));
  for(const p of[0,.012,.025]){HW.pri(p);console.log('常用字加分',p);rep('工整',l,c=>[c,R(real[c],m)]);rep('潦草+三成连笔',l,c=>[c,R(mess(real[c],.3,0),m)]);rep('潦草+笔顺乱',l,c=>[c,R(mess(real[c],0,.25),m)])}
}
if(what==='kana'){HW.load(file);const k=J('kvg'),t=J('tja');const l=Object.keys(k).filter(c=>/^[あ-んア-ン]$/.test(c)&&!/[ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮゐゑヰヱ]/.test(c));const w=l.flatMap(c=>[1,2,3].map(()=>c));
  rep('假名 潦草',w,c=>[c,R(mess(t[c]||k[c],0,0),4)]);rep('假名混汉字 潦草',w,c=>[c,R(mess(t[c]||k[c],0,0),6)])}
if(what==='en'||what==='word'){
  HW.load(fs.readFileSync(S+'hand_hold.txt','utf8'));const T=J('letters_test');
  if(what==='en'){const l=Object.entries(T).flatMap(([c,a])=>a.map(s=>[c,s]));const cf=c=>/[cosvwxzupkyjif]/i.test(c)?c.toLowerCase():c==='0'?'o':c==='1'?'l':c==='I'?'l':c;rep('单个字母数字',l,([c,s])=>[cf(c),[...new Set(HW.rec(mess(s,0,0,.6),64,14).map(x=>cf(x[0])))]])}
  else{const Hh={};for(const c of 'acemnorsuvwxz')Hh[c]=[.45,.55];for(const c of 'gpqy')Hh[c]=[.45,.8];for(const c of 'bdfhklt')Hh[c]=[0,1];Hh.i=[.2,.8];Hh.j=[.2,1.1];
    const E=new Set(fs.readFileSync(__dirname+'/../web/data/en.txt','utf8').split('\n'));const rank=[...E];
    const ws=pick(rank.slice(0,2500).filter(w=>/^[a-z]{2,8}$/.test(w)),M/2|0);
    const mk=w=>{let x=0;const f=rnd()*5|0,o=[];for(const c of w){const s=mess(T[c][f]||T[c][0],0,0,.5),[t,h]=Hh[c];let a=1e9,b=-1e9,q=1e9,z=-1e9;for(const p of s)for(const[u,v]of p){a=Math.min(a,u);b=Math.max(b,u);q=Math.min(q,v);z=Math.max(z,v)}const k=h*100/Math.max(z-q,(b-a)*.6,1);for(const p of s)o.push(p.map(([u,v])=>[x+(u-a)*k,t*100+(v-q)*k]));x+=(b-a)*k+8+rnd()*8}return o};
    rep('英文单词',ws,w=>[w,HW.line(mk(w),64).map(x=>x[0].toLowerCase()).filter((x,i,a)=>a.indexOf(x)===i).slice(0,10)]);
    HW.words(rank.join('\n'));rep('英文单词+查词典',ws,w=>[w,HW.line(mk(w),64).map(x=>x[0].toLowerCase()).filter((x,i,a)=>a.indexOf(x)===i).slice(0,10)])}
}
if(what==='multi'){HW.load(file);const t=J('tja'),z=J('tzh');const go=(name,ws,d,m)=>rep(name,ws.filter(w=>[...w].every(c=>d[c])),w=>{let x=0;const o=[];for(const c of w){for(const s of mess(d[c],0,0,.6))o.push(s.map(([a,b])=>[a+x,b]));x+=285+rnd()*30}return[w,HW.line(o,m).map(x=>x[0]).slice(0,10)]});
  go('日语两三个字连写','学校 学生 明日 天気 友達 勉強 電話 会議 日本語 先生 時間 今日 仕事 家族 新聞 図書館 自転車 病院 食べ物 飲み物 大学 駅前 会社 旅行 料理 音楽 映画 写真 名前 意味'.split(' '),t,6);
  go('中文两三个字连写','学校 学生 明天 天气 朋友 学习 电话 会议 日本 老师 时间 今天 工作 家人 新闻 图书馆 自行车 医院 食物 饮料 大学 公司 旅行 料理 音乐 电影 照片 名字 意思 谢谢'.split(' '),z,1)}
if(what==='speed'){const t=performance.now();HW.load(file);console.log('载入',(performance.now()-t|0)+'ms',HW.size(),'占内存',(process.memoryUsage().rss/1e6|0)+'MB');const z=J('tzh');const l=pick(Object.keys(z),100);rep('中文 全部字形',l,c=>[c,R(mess(z[c],0,0),1)]);rep('日文 全部字形',l,c=>[c,R(mess(z[c],0,0),6)])}
