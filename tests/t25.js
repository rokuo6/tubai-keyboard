/* 录音包：每个等级抽几条，真的能解码、时长正常；下载/删除；说明文字 */
const {start}=require('./t.js');(async()=>{const x=await start({skip:1});const {p}=x;const ok=(n,v)=>{console.log(v?'ok':'坏',n);if(!v)process.exitCode=1};
 await p.waitForSelector('#boot',{state:'detached'});
 const r=await p.evaluate(async()=>{const j=await(await fetch('voice/index.json')).json();const C=new OfflineAudioContext(1,24000,24000);const bad=[],out={};let n=0;
  for(const v in j.p)for(const k in j.p[v]){const m=j.p[v][k],b=await(await fetch(`voice/${v}-${k}.mp3`)).arrayBuffer();let o=0;const at=[];for(let i=0;i<m.length;i+=2){at.push([m[i],o,m[i+1]]);o+=m[i+1]}if(o!==b.byteLength||j.size[v+'-'+k]!==o)bad.push([v,k,'大小']);
   for(const q of[at[0],at[at.length>>1],at.at(-1)]){try{const a=await C.decodeAudioData(b.slice(q[1],q[1]+q[2]));n++;const d=a.getChannelData(0);let e=0;for(let i=0;i<d.length;i+=7)e=Math.max(e,Math.abs(d[i]));if(a.duration<.15||a.duration>25||e<.02)bad.push([v,k,q[0],a.duration,e])}catch(e){bad.push([v,k,q[0],'解不开'])}}}
  return{n,bad,lv:j.lv}});ok(`抽查 ${r.n} 条都能播 ${JSON.stringify(r.bad.slice(0,6))}`,!r.bad.length);console.log(JSON.stringify(r.lv));
 ok('流行语四个角色都有录音',await p.evaluate(async()=>{const l=(await slang());const miss=[];for(const v of['3','47','16','8'])for(const w of l)for(const t of[w.w,w.ex])if(!Voice.has(v,'t:'+t))miss.push(v+t);console.log(miss.length);window.__m=miss;return!miss.length}));console.log(await p.evaluate(()=>__m.slice(0,8)));
 await p.evaluate(()=>ACT.voices());console.log(await p.$$eval('.over .row small',l=>l.map(e=>e.textContent).filter(t=>/录了/.test(t))));
 console.log(x.errs);if(x.errs.length)process.exitCode=1;await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
