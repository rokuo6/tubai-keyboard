/* 换键盘（四选一）、更多里换键位、手写三种语言一起认。node t42.js 1|2 */
const A=require('./apk.js'),fs=require('fs');const part=process.argv[2]||'1';let bad=0;const ok=(n,c,x='')=>{if(!c)bad++;console.log((c?'✓ ':'✗ ')+n+(x!==''?'　'+x:''))};
(async()=>{
 const x=await A.open({ime:1}),{p}=x;await p.waitForFunction(()=>Eng.ready('all'),null,{timeout:40000});await p.waitForTimeout(600);
 const cdp=await p.context().newCDPSession(p);const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([a,b])=>({x:a,y:b}))}),w=ms=>p.waitForTimeout(ms);
 const st=()=>p.evaluate(()=>(KB.hand()?'hw':KB.lang())+':'+KB.layout()),mid=async s=>{const b=await p.locator(s).first().boundingBox();return[b.x+b.width/2,b.y+b.height/2]};
 const LK='#kb [data-k=lang]';
 if(part==='1'){
  ok('一开始是日语 26 键',await st()==='ja:26',await st());
  const seq=[];for(let i=0;i<3;i++){await p.locator(LK).tap();await w(60);seq.push(await st())}ok('点一下：日语→中文→英文→日语',seq.join(' ')==='zh:26 en:26 ja:26',seq.join(' '));
  /* 按住 */
  const [lx,ly]=await mid(LK);await T('touchStart',[[lx,ly]]);await w(330);
  const g=await p.evaluate(()=>{const m=document.querySelector('.lsel'),r=m.getBoundingClientRect(),k=document.getElementById('kb').getBoundingClientRect();return{in:r.top>=k.top&&r.bottom<=k.bottom,h:r.height,cw:r.width/4,t:[...m.children].map(b=>b.innerText.replace('\n',' ')).join('｜'),k:k.height}});
  ok('按住出来四个格子',g.t==='中文 26 键｜日语 26 键｜英文 26 键｜手写 中日英',g.t);ok('全在键盘里面，手指点得到',g.in,`格子 ${g.cw}×${g.h}`);await x.shot('q1');
  await T('touchMove',[[lx-40,ly]]);await w(30);await T('touchMove',[[150,ly-10]]);await w(30);ok('不用往上抬，横着滑就能选',await p.$eval('.lsel .hv',b=>b.dataset.l)==='ja');
  await T('touchMove',[[60,ly-80]]);await w(30);await x.shot('q2');ok('滑到中文',await p.$eval('.lsel .hv',b=>b.dataset.l)==='zh');await T('touchEnd',[]);await w(60);ok('松手就换好',await st()==='zh:26'&&!await p.$('.lsel'),await st());
  /* 按住不滑，松手后再点 */
  await T('touchStart',[[lx,ly]]);await w(330);await T('touchEnd',[]);await w(80);ok('不滑直接松手，格子留着',!!await p.$('.lsel'));const h0=await p.$eval('#kb',e=>e.offsetHeight);
  await p.locator('.lsel [data-l=hw]').tap();await w(80);ok('再点手写，换成手写',await st()==='hw:hw',await st());ok('换成手写，键盘高度不变',await p.$eval('#kb',e=>e.offsetHeight)===h0,h0+'');await x.shot('q3');
  await p.locator(LK).tap();await w(60);ok('手写时点一下，回到刚才的中文',await st()==='zh:26',await st());
  /* 很快地一划 */
  await T('touchStart',[[lx,ly]]);await w(40);await T('touchMove',[[lx-30,ly-20]]);await w(16);await T('touchMove',[[230,ly-60]]);await w(16);await T('touchEnd',[]);await w(60);ok('不等，直接一划也行',await st()==='en:26',await st());
  await T('touchStart',[[lx,ly]]);await w(300);await T('touchMove',[[lx,ly-250]]);await w(20);await T('touchEnd',[]);await w(60);ok('滑到外面松手，不换',await st()==='en:26'&&!await p.$('.lsel'));
  await T('touchStart',[[lx,ly]]);await w(300);await T('touchEnd',[]);await w(50);await p.locator('#kb [data-k="c:q"]').tap();await w(60);ok('格子留着时点别的键，格子收起来',!await p.$('.lsel'));await p.evaluate(()=>KB.clearRaw());
  /* 上面不闪 */
  const m=await p.evaluate(async()=>{let n=0;const o=new MutationObserver(l=>n+=l.length);o.observe(document.querySelector('.strip'),{childList:true,subtree:true,characterData:true});for(const l of ['zh','ja','en','ja','zh'])KB.setLang(l),await new Promise(r=>setTimeout(r,120));KB.setHand();await new Promise(r=>setTimeout(r,300));KB.setLang('ja');await new Promise(r=>setTimeout(r,200));o.disconnect();return n});ok('换来换去，释义条一次都没重画',m===0,m+'');
  /* 更多里换键位 */
  await p.locator('#kb .tool [data-v=more]').tap();await w(300);await x.shot('q4');await p.locator('#kb .mg [data-v=lay]').first().tap();await w(100);await x.shot('q5');
  const L=await p.$$eval('#kb .lay',l=>l.map(d=>d.innerText.replace(/\n/g,' ')).join('｜'));ok('更多里能选中文和日语的键位',L==='中文用 拼音 26 键 拼音九键 小鹤双拼 五笔 86 笔画｜日语用 26 键 九宫格',L);
  await p.locator('#kb .lay [data-v="zh:9"]').tap();await w(60);await p.locator('#kb .lay [data-v="ja:9"]').tap();await w(60);ok('选中的有标记',await p.$$eval('#kb .lay .on',l=>l.map(b=>b.textContent).join())==='拼音九键,九宫格');
  await p.locator('#kb .kbar [data-k="p:"]').tap();await w(80);ok('回来就是九宫格',await st()==='ja:9',await st());await x.shot('q6');await p.locator(LK).tap();await w(60);ok('中文是九键',await st()==='zh:9',await st());await x.shot('q7');ok('键盘上不再有来回切的「26键」',!await p.$('#kb [data-k=lay]'));
  await p.locator('#kb [data-k="c:6"]').tap();await p.locator('#kb [data-k="c:4"]').tap();await w(250);ok('九键能打字',(await x.cands()).length>3,(await x.cands()).slice(0,5).join(' '));await p.evaluate(()=>KB.clearRaw());
  const [ax,ay]=await mid(LK);await T('touchStart',[[ax,ay]]);await w(300);{const z=(await p.$eval('.lsel',m=>m.innerText.replace(/\s+/g,' ')));ok('格子上写着各自的键位',z==='中文 九键 日语 九宫格 英文 26 键 手写 中日英',z)};await T('touchEnd',[]);
  /* 密码框 */
  await p.evaluate(()=>__start({kind:'pass'}));await w(200);const [bx,by]=await mid(LK);await T('touchStart',[[bx,by]]);await w(320);await T('touchEnd',[]);await w(50);ok('密码框里不让换',!await p.$('.lsel')&&(await st()).startsWith('en'));
  /* 手写状态记住，网址框不受影响 */
  await p.evaluate(()=>{__start({kind:'text'})});await w(150);await p.evaluate(()=>KB.setHand());await p.evaluate(()=>__start({kind:'url'}));await w(150);ok('网址框还是英文',await st()==='en:26',await st());await p.evaluate(()=>__start({kind:'text'}));await w(150);ok('回到普通框还是手写',await st()==='hw:hw',await st());
  await p.evaluate(()=>localStorage.setItem('tubai.set',JSON.stringify({lzh:{v:'hw',t:1},lja:{v:'hw',t:1},lang:{v:'zh',t:1}})));await p.reload();await p.waitForFunction(()=>Eng.ready('mix'),null,{timeout:40000});await w(400);ok('旧版本里把中文设成手写的，升级后不坏',await st()==='zh:26',await st());
 }else{
  const J=n=>JSON.parse(fs.readFileSync(__dirname+'/hw/'+n+'.json'));const ja=J('tja'),zh=J('tzh'),T_=J('letters_test');
  await p.evaluate(()=>KB.setHand());await w(1500);const b=await p.locator('.hw').boundingBox();ok('手写区',b.width>280&&b.height>140,`${b.width.toFixed(0)}×${b.height.toFixed(0)}`);
  const draw=async(st,x0,y0,k)=>{for(const s of st){await T('touchStart',[[x0+s[0][0]*k,y0+s[0][1]*k]]);for(const q of s.slice(1))await T('touchMove',[[x0+q[0]*k,y0+q[1]*k]]);await T('touchEnd',[])}};
  const k=.5,X=b.x+70,Y=b.y+12;const cand=async()=>{await p.waitForFunction(()=>document.querySelector('.cand [data-c]'),null,{timeout:9000});await w(450);return(await x.cands()).slice(0,6)};const clr=()=>p.evaluate(()=>{KB.clearRaw();__f.t='';__f.s=__f.e=0;__start({kind:'text'})}).then(()=>w(120));
  const word=t=>{const Hh={h:[0,1],e:[.45,.55],l:[0,1],o:[.45,.55],t:[0,1],k:[0,1],y:[.45,.8],n:[.45,.55],i:[.2,.8],g:[.45,.8],a:[.45,.55],p:[.45,.8]};let X0=0;const o=[];for(const c of t){const s=T_[c][1]||T_[c][0],[tp,h]=Hh[c];let a=1e9,B=-1e9,q=1e9,z=-1e9;for(const P of s)for(const[u,v]of P){a=Math.min(a,u);B=Math.max(B,u);q=Math.min(q,v);z=Math.max(z,v)}const kk=h*100/Math.max(z-q,(B-a)*.6,1);for(const P of s)o.push(P.map(([u,v])=>[X0+(u-a)*kk,tp*100+(v-q)*kk]));X0+=(B-a)*kk+14}return o};
  await draw(zh['谢'],X,Y,k);let c=await cand();ok('写中文「谢」',c[0]==='谢',c.join(' '));await x.shot('q8');
  await draw([],0,0,1);await w(1100);await draw(zh['谢'],X,Y,k);await w(500);await w(1100);await draw(zh['你'],X,Y,k);c=await cand();await w(1100);await p.locator('.cand [data-c="0"]').tap();await w(300);ok('停一下接着写，连成「谢谢你」',await x.text()==='谢谢你',await x.text());
  await clr();await draw(ja['ね'],X,Y,k);c=await cand();ok('写假名「ね」',c[0]==='ね',c.join(' '));await clr();
  await draw(ja['勉'],X,Y,k);c=await cand();const rt=await p.$eval('.cand [data-c="0"]',b=>b.querySelector('rt')?.textContent||'');ok('写日语汉字「勉」，上面标读音',c[0]==='勉'&&/べん/.test(rt),c.join(' ')+' '+rt);
  await w(1100);await draw(ja['強'],X,Y,k);await cand();await p.locator('.cand [data-c="0"]').tap();await w(700);ok('连着写「勉強」，释义条给整个词',await x.text()==='勉強'&&/勉強/.test(await p.$eval('.strip',e=>{const z=e.cloneNode(true);z.querySelectorAll('rt').forEach(r=>r.remove());return z.textContent})),await x.text());
  await clr();await draw(word('hello'),b.x+20,b.y+26,.75);c=await cand();ok('不用换，直接写英文 hello',c[0]==='hello',c.join(' '));await x.shot('q9');await p.locator('.cand [data-c="0"]').tap();await w(300);ok('英文后面自动空一格',await x.text()==='hello ',JSON.stringify(await x.text()));
  await draw(zh['你'],X,Y,k);c=await cand();await p.locator('.cand [data-c="0"]').tap();await w(300);ok('后面写汉字，空格收回来',await x.text()==='hello你',await x.text());
  await clr();await p.evaluate(()=>{__f.t='これは';__f.s=__f.e=3;__start({kind:'text'})});await w(200);await draw(zh['图'],X,Y,k);c=await cand();ok('日语后面写简体「图」，先给日语的「図」',c[0]==='図'&&c.includes('图'),c.join(' '));
  await clr();await p.evaluate(()=>{__f.t='你们的';__f.s=__f.e=3;__start({kind:'text'})});await w(200);await draw(zh['图'],X,Y,k);c=await cand();ok('中文后面写「图」，先给「图」',c[0]==='图'&&c.includes('図'),c.join(' '));
  await p.locator('#kb [data-k=un]').tap();await w(300);await p.locator('#kb .hwk [data-k=del]').tap();await w(200);ok('撤一笔、删除都好使',await x.text()==='你们的'&&!await p.$('.cand [data-c]'));
  /* 写得飞快：不越积越多，最后给的是完整的字 */
  await clr();const t0=Date.now();await draw(zh['鹅']||zh['鸡'],X,Y,k);c=await cand();ok('连笔很快也跟得上',c[0]===(zh['鹅']?'鹅':'鸡'),c.join(' ')+` ${Date.now()-t0}ms`);
  await clr();await p.evaluate(()=>KB.setLang('zh'));await w(100);await p.evaluate(()=>KB.setHand());await w(300);await draw(zh['学'],X,Y,k);c=await cand();ok('从中文过来也一样认',c[0]==='学',c.join(' '));
  /* 第一次用：字形还没载入就连着写两个字 */
  const c2=await p.context().newPage();await c2.close();await clr();await p.evaluate(()=>{const O=Worker.prototype.postMessage;window.__slow=1;Worker.prototype.postMessage=function(m){if(m.fn==='both'&&window.__slow)setTimeout(()=>O.call(this,m),1700);else O.call(this,m)}});
  await draw(zh['谢'],X,Y,k);await w(1000);await draw(zh['你'],X,Y,k);await w(1000);await draw(zh['们'],X,Y,k);await w(5500);await p.locator('.cand [data-c="0"]').tap();await w(300);ok('认得慢时连着写三个字，不叠在一起，顺序也对',await x.text()==='谢你们',await x.text());
  /* 刚启动、词库还没载好就写 */
  await p.route(u=>/lex\.txt|deck\.json/.test(u.pathname),async r=>{await new Promise(f=>setTimeout(f,3500));r.continue()});await p.reload();await p.waitForFunction(()=>typeof KB!=='undefined'&&KB.visible());await w(300);await p.evaluate(()=>KB.setHand());await w(400);const e0=await p.evaluate(()=>Eng.ready('mix'));
  await draw(zh['你'],X,Y,k);await w(400);await x.shot('q10');const tip=await p.$eval('.cand',c=>c.textContent);await p.locator('#kb [data-k=sp]').tap();await w(300);ok('词库没载好时写字，不会打出怪符号',!e0&&!/✍/.test(await x.text())&&/载入/.test(tip),JSON.stringify(await x.text())+' '+tip);
  await p.evaluate(()=>{__f.t='';__f.s=__f.e=0;__start({kind:'text'})});await w(100);await draw(zh['你'],X,Y,k);await p.waitForFunction(()=>Eng.ready('mix'),null,{timeout:30000});await w(2500);c=await x.cands();ok('载好以后自己认出来',c[0]==='你',c.join(' '));
 }
 ok('没有报错',!x.errs.length,x.errs.slice(0,3).join(' | '));await A.done();console.log(bad?`有 ${bad} 项不对`:'全部通过');process.exit(bad?1:0)})().catch(e=>{console.log('坏了',e.message.split('\n').slice(0,3).join(' '));process.exit(2)});
