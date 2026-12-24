/* GitHub 上的网页版：手机大小走一遍 */
const {chromium,devices}=require('playwright');const S='/tmp/';let bad=0;const T=(n,ok,x)=>{if(!ok)bad++;console.log(ok?'对':'错',n,x===undefined?'':JSON.stringify(x).slice(0,300))};
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1}),p=await c.newPage();const er=[],out=[];p.on('pageerror',e=>er.push(e.message));p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1')&&!/^(blob|data):/.test(r.url()))out.push(r.url())});
await p.goto('http://127.0.0.1:8140/tubai-keyboard/');await p.waitForFunction(()=>typeof Eng!=='undefined'&&Eng.ready('mix'),0,{timeout:40000});await p.waitForTimeout(2500);await p.screenshot({path:S+'g1.png'});
await p.evaluate(()=>{Store.set('prog','hello',1)});await p.reload();await p.waitForFunction(()=>typeof Eng!=='undefined'&&Eng.ready('all'),0,{timeout:40000});await p.waitForTimeout(500);T('打开时没有连到外面',!out.length,out);
await p.evaluate(()=>showTab('type'));await p.waitForTimeout(300);await p.tap('#note');for(const s of 'keaii')await p.tap(`#kb [data-k="c:${s}"]`);await p.waitForTimeout(500);const c0=await p.evaluate(()=>[...document.querySelectorAll('#kb [data-c]')].slice(0,4).map(b=>b.innerText.replace(/\s/g,'')));T('keaii',c0.some(x=>/可|愛/.test(x)),c0);await p.screenshot({path:S+'g2.png'});await p.tap('#kb [data-c="0"]');await p.waitForTimeout(200);
/* 四个声音、例句都念得出来 */
const v=await p.evaluate(async()=>{const o={};const a0=window.Audio;let n=0;window.Audio=function(u){n++;const a=new a0(u);a.muted=true;return a};const i=(await eng('infos',['可愛い|かわいい','猫|ねこ']))[1].id;for(const k of['3','47','16','8']){const m=n;await Voice.word(i,'ねこ',k);o[k]=n-m}const m=n;await Voice.sent(i,0,'x');o.ex=n-m;return[i,o,Voice.lite()]});T('录音',['3','47','16','8','ex'].every(k=>v[1][k]===1),v);
await p.evaluate(()=>showTab('me'));await p.waitForTimeout(300);await p.screenshot({path:S+'g3.png'});T('有下载入口',await p.evaluate(()=>!!document.querySelector('#p-me a[href*="github.com/rokuo6"]')));
const tx=async f=>{await p.evaluate(f);await p.waitForTimeout(700);const t=await p.evaluate(()=>document.body.innerText);return t};
let t=await tx(()=>ACT.voices());T('声音页没有提 Claude',!/Claude/.test(t)&&/春日部/.test(t));await p.evaluate(()=>closeTop());await p.waitForTimeout(300);
t=await tx(()=>ACT.ai());T('AI 设置说清楚',/网页版不收密钥/.test(t));await p.screenshot({path:S+'g4.png'});await p.evaluate(()=>closeTop());await p.waitForTimeout(300);
t=await tx(()=>ACT.backup());T('备份页没有提 Claude',!/Claude/.test(t));await p.evaluate(()=>closeTop());await p.waitForTimeout(300);
t=await tx(()=>openSlang());T('流行语没有联网按钮',!/联网找/.test(t));await p.evaluate(()=>closeTop());await p.waitForTimeout(300);
const a=await p.evaluate(async()=>{try{await AI.ask([{role:'user',content:'x'}]);return'?'}catch(e){return AI.errText(e)}});T('问 AI 时的话',/装了安卓版/.test(a),a);
const m=await (await p.request.get('http://127.0.0.1:8140/tubai-keyboard/app.webmanifest')).json();T('可以添加到主屏幕',m.display==='standalone'&&m.icons.length===2);
T('没有报错',!er.length,er);console.log(bad?'有错 '+bad:'全对');process.exit()})().catch(e=>{console.log('出错',e.message);process.exit()});
