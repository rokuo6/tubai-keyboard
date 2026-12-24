/* 1.4：收起再弹出；词典没回音时字母也要显示；look() */
const A=require('../apk.js');const w=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;const T=(n,ok,x)=>{if(!ok)bad++;console.log(ok?'对':'错',n,x===undefined?'':JSON.stringify(x))};
(async()=>{const x=await A.open({ime:true}),{p}=x;await p.waitForFunction(()=>Eng.ready('all'),0,{timeout:40000});await w(300);
const tap=s=>p.locator(`#kb [data-k="c:${s}"]`).tap(),top=()=>p.evaluate(()=>document.querySelector('#kb .top1').innerText),look=n=>p.evaluate(n=>IME.look(n),n);
for(const L of['zh','ja','en']){await p.evaluate(L=>KB.setLang(L),L);await w(150);
 for(let i=0;i<4;i++){for(const s of 'you')await tap(s);await p.evaluate(()=>{IME.stop()});await w([0,60,300,700][i]);await p.evaluate(()=>IME.start({kind:'text',again:false,priv:false,seq:0,go:'',b:'',s:'',a:''}));T(L+' 弹出后是空的',await p.evaluate(()=>KB.raw())==='');for(const s of 'you')await tap(s);await w(450);T(L+' 弹出后能打',(await p.evaluate(()=>KB.raw()))==='you'&&/you|よう|よ/.test(await top()),(await top()).slice(0,20));await p.evaluate(()=>KB.clearRaw());await w(50)}}
const n=await p.evaluate(()=>{let k=0;while(IME.look(k)===0&&k<999)k++;return k});T('look 数得到手指',n>50,n);T('look 平时是 0',await look(0)===0);
/* 引擎忽然没了 */
await p.evaluate(()=>{KB.setLang('zh');Eng._kill()});await w(100);await tap('n');await tap('i');await w(400);const a=await top();T('没回音 0.4 秒后看得到字母',/ni/.test(a),a.slice(0,30));await w(1500);const b=await top();T('没回音 2 秒后说在载入',/ni/.test(b)&&/载入/.test(b),b.slice(0,40));await tap('h');await tap('a');await tap('o');await w(400);T('接着打也看得到',/nihao/.test(await top()));
await p.waitForFunction(()=>/你好/.test(document.querySelector('#kb .top1').innerText),0,{timeout:45000}).then(()=>T('词典回来后自己补上你好',true)).catch(async()=>T('词典回来后自己补上你好',false,await top()));
console.log(bad?'有错 '+bad:'全对');process.exit()})().catch(e=>{console.log('出错',e.message);process.exit()});
