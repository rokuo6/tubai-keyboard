/* 从词库例句统计搭配 → web/data/lm.txt。用法 node lm_build.js [留出的份数] [输出]；手写的常见搭配在 colloc.txt */
const fs=require('fs');const E=require('../web/engine.js');const dir=__dirname+'/../web/data/',hold=+process.argv[2]||0,out=process.argv[3]||dir+'lm.txt';
(async()=>{await E.boot(async f=>fs.readFileSync(dir+f,'utf8'),()=>{});E.D.lm=null;
const U=new Map(),B=new Map(),K=new Map(),inc=(m,a,b,n=1)=>{let o=m.get(a);if(!o)m.set(a,o=new Map());o.set(b,(o.get(b)||0)+n)};let n=0,ok=0;const seen=new Set();
E.D.exs.forEach((x,i)=>{if(hold&&i%hold===0)return;for(const[rb]of x[1])for(const q of rb.replace(/\*/g,'').split(/[。、？！?!「」（）()　 …・]+/)){
  const s=q.replace(/\{([^|]*)\|[^}]*\}/g,'$1'),r=E.hira(q.replace(/\{[^|]*\|([^}]*)\}/g,'$1'));if(!r||/[^ぁ-ゖー]/.test(r)||r.length>40||seen.has(s))continue;seen.add(s);n++;
  const p=E.jaConvert(r,{pure:1,force:s});if(!p)continue;ok++;let prev=null;p.forEach((e,j)=>{inc(U,e.r,e.s);if(p[j+1])inc(K,e.s,p[j+1].s);if(e.f)return;if(prev)inc(B,prev,e.k);prev=e.k})}});
for(const l of fs.readFileSync(__dirname+'/colloc.txt','utf8').split('\n')){const[a,...b]=l.trim().split(/ +/);for(const x of b)inc(B,a,x,12)}
for(const d of E.D.deck){const k={5:8,4:3,3:1}[d.lv];if(k)inc(U,E.hira(d.r).replace(/[〜～]/g,''),d.w.replace(/[〜～]/g,''),k)}
const dump=(h,m)=>'#'+h+'\n'+[...m].map(([a,o])=>a+'\t'+[...o].filter(([b])=>!/[0-9 ]/.test(b)).map(([b,c])=>b+(c>1?c:'')).join(' ')).join('\n')+'\n';
/* 只有一种写法的读音不用存 */
for(const[a,o]of U)if(o.size===1){const s=[...o.keys()][0],es=E.jaConvert(a,{pure:1}).c.filter(c=>c.q===a.length&&c.seg.length===1&&c.t!==s);if(!es.length)U.delete(a)}
fs.writeFileSync(out,dump('U',U)+dump('B',B)+dump('K',K));console.log('例句',n,'切好',ok,'→',out,fs.statSync(out).size)})();
