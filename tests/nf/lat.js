/* 每按一下到出候选要多久。lat.js 语言 几倍慢 文件夹 */
const A=require('../apk.js');const w=ms=>new Promise(r=>setTimeout(r,ms));const [,,L,SL]=process.argv;
(async()=>{const x=await A.open({ime:true}),{p}=x;await p.waitForFunction(()=>Eng.ready('all'),0,{timeout:40000});await p.evaluate(l=>KB.setLang(l),L);await w(300);
const c=await p.context().newCDPSession(p);
/* worker 也一起减速 */
const ws=p.workers();await c.send('Emulation.setCPUThrottlingRate',{rate:+SL});
await p.evaluate(()=>{window.LT=[];const t=document.querySelector('.top1');let q=[];addEventListener('pointerdown',e=>{q.push(performance.now())},true);const o=Eng.call;new MutationObserver(()=>{const n=performance.now();requestAnimationFrame(()=>{const m=performance.now();if(!q.length)return;LT.push([Math.round(n-q[0]),Math.round(m-q[q.length-1]),q.length]);q=[]})}).observe(t,{childList:true,subtree:true})});
const B=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.keys .k[data-k^="c:"]')].map(b=>{const r=b.getBoundingClientRect();return[b.dataset.k.slice(2),[r.left+r.width/2,r.top+r.height/2]]})));
const T={zh:'jintiantiabqizhenhaowomenyiqichuquwanbahaobuhao',ja:'kyouhatotemoiitenkidrsuneisshoniikimashouka',en:'internationalisation'}[L];
const kt=[];for(const k of T){const[a,b]=B[k]||B.a,t=Date.now();await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a,y:b}]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});kt.push(Date.now()-t);await w(Math.max(0,140-(Date.now()-t)))}await w(1500);
const l=await p.evaluate(()=>LT);const s=l.map(a=>a[0]).sort((a,b)=>a-b);console.log(L,'慢'+SL+'倍','按',T.length,'次，出候选',l.length,'次 | 等候选 中位',s[s.length>>1],'九成',s[s.length*.9|0],'最慢',s.at(-1),'ms | 按键本身 最慢',Math.max(...kt),'ms',(await x.cands()).slice(0,1));process.exit()})().catch(e=>{console.log(e.message);process.exit()});
