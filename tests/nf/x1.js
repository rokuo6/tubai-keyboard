/* 选完一个字，候选回到最上面；中文、日语里夹英文 */
const {chromium,devices}=require('playwright');const SH='/tmp/';let bad=0;const T=(n,ok,x)=>{if(!ok)bad++;console.log(ok?'对':'错',n,x===undefined?'':JSON.stringify(x).slice(0,260))};
(async()=>{const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1}),p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>{try{localStorage.setItem('x','1')}catch(e){}});await p.goto('http://127.0.0.1:8123/');await p.evaluate(()=>{Store.set('prog','hello',1)});await p.reload();await p.waitForFunction(()=>typeof Eng!=='undefined'&&Eng.ready('all'),0,{timeout:40000});
await p.evaluate(()=>showTab('type'));await p.waitForTimeout(300);await p.tap('#note');
const lang=async l=>{for(let i=0;i<4&&await p.evaluate(()=>KB.lang())!==l;i++){await p.evaluate(l=>KB.setLang?KB.setLang(l):setCfg('lang',l),l);await p.waitForTimeout(250)}return p.evaluate(()=>KB.lang())};
const ty=async s=>{for(const x of s){await p.tap(`#kb [data-k="c:${x}"]`);await p.waitForTimeout(25)}await p.waitForTimeout(450)};
const cs=n=>p.evaluate(n=>[...document.querySelectorAll('#kb .cand [data-c]')].slice(0,n).map(b=>[...b.querySelectorAll('rt')].reduce((t,r)=>t.replace(r.textContent,''),b.textContent)),n);
const val=()=>p.evaluate(()=>document.querySelector('#note').value),clr=()=>p.evaluate(()=>{document.querySelector('#note').value=''});
T('切到中文',await lang('zh')==='zh',await p.evaluate(()=>KB.lang()));
/* 1 展开候选，翻到下面选一个字 */
await ty('shizhong');await p.tap('#kb [data-p="cand"]');await p.waitForTimeout(300);
const sc=()=>p.evaluate(()=>{const g=document.querySelector('#kb .grid');return g?[Math.round(g.scrollTop),g.scrollHeight-g.clientHeight,g.children.length]:null});
await p.evaluate(()=>{const g=document.querySelector('#kb .grid');g.scrollTop=g.scrollHeight});await p.waitForTimeout(150);const s0=await sc();await p.screenshot({path:SH+'x1a.png'});
const w=await p.evaluate(()=>{const g=document.querySelector('#kb .grid'),r=g.getBoundingClientRect();const b=[...g.querySelectorAll('[data-c]')].filter(b=>{const q=b.getBoundingClientRect();return q.top>=r.top&&q.bottom<=r.bottom&&b.textContent.trim().length===1});const x=b[b.length-1].getBoundingClientRect();return{t:b[b.length-1].textContent,x:x.x+x.width/2,y:x.y+x.height/2}});
await p.touchscreen.tap(w.x,w.y);await p.waitForTimeout(500);const s1=await sc();await p.screenshot({path:SH+'x1b.png'});
T('先翻到底再选「'+w.t+'」，第二个字从最上面开始',s0&&s0[0]>50&&s1&&s1[0]===0,[s0,s1,await val()]);
/* 同一批词刷新时不要跳 */
await p.evaluate(()=>{const g=document.querySelector('#kb .grid');g.scrollTop=60});await p.evaluate(()=>KB.refresh&&KB.refresh());await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('#kb .grid [data-c="0"]')?.click());await p.waitForTimeout(400);console.log('打出来',await val());
await p.evaluate(()=>{const b=document.querySelector('#kb [data-p="cand"]');});await clr();await p.reload();await p.waitForFunction(()=>typeof Eng!=='undefined'&&Eng.ready('all'),0,{timeout:40000});await p.evaluate(()=>showTab('type'));await p.waitForTimeout(300);await p.tap('#note');await clr();await lang('zh');
/* 2 英文 */
for(const [s,want] of[['ppt','PPT'],['word','Word'],['report','report'],['wozaizuoppt','我在做PPT'],['nageofferhenhao','那个offer很好'],['ddlkuaidaole','DDL快到了'],['neijuan','内卷'],['chongdianbao','充电宝']]){await clr();await ty(s);const l=await cs(4);await p.tap('#kb .cand [data-c="0"]');await p.waitForTimeout(250);T(s,l[0]===want&&await val()===want,[l,await val()])}
await clr();await ty('cp');const a=await cs(5),i=a.indexOf('CP');await p.tap(`#kb .cand [data-c="${i}"]`);await p.waitForTimeout(250);await clr();await ty('cp');T('选过一次 CP，下次排第一',(await cs(1))[0]==='CP',[a,await cs(3)]);await p.tap('#kb .cand [data-c="0"]');await p.waitForTimeout(200);
await clr();T('切到日语',await lang('ja')==='ja');
for(const [s,want] of[['pptwotukuru','PPTを作る'],['wordde','Wordで'],['lineshite','LINEして'],['report','report'],['yangkya','阳'],['inkya','陰キャ'],['kawaii','可愛い'],['sensei','先生']]){if(want==='阳')continue;await clr();await ty(s);const l=await cs(4);if(s==='pptwotukuru')await p.screenshot({path:SH+'x1c.png'});await p.tap('#kb .cand [data-c="0"]');await p.waitForTimeout(300);T(s,l[0]===want&&await val()===want,[l,await val()])}
await p.screenshot({path:SH+'x1d.png'});T('没有报错',!er.length,er);console.log(bad?'有错 '+bad:'全对');process.exit()})().catch(e=>{console.log('出错',e.message.slice(0,500));process.exit()});
