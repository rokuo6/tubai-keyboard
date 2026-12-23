const {start}=require('./t.js');const D=process.argv[2]||'';(async()=>{
 const x=await start({skip:1,hash:'#type',dark:!!D,w:360,h:700});const {p,shot,note}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 const c=await p.context().newCDPSession(p);const touch=(t,a)=>c.send('Input.dispatchTouchEvent',{type:t,touchPoints:a.map(q=>({x:q[0],y:q[1]}))});
 const paste=(sel,t)=>p.evaluate(([sel,t])=>{const e=document.querySelector(sel);e.focus();const d=new DataTransfer();d.setData('text/plain',t);e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))},[sel,t]);
 const chips=()=>p.$$eval('.chips [data-w]',l=>l.map(e=>{const r=e.getBoundingClientRect(),k=e.cloneNode(true);k.querySelectorAll('rt').forEach(x=>x.remove());return{t:k.textContent,on:e.classList.contains('on'),x:r.left+Math.min(18,r.width/2),y:r.top+r.height/2}}));
 const slide=async(a,b,hold=260)=>{await touch('touchStart',[a]);await p.waitForTimeout(hold);for(let i=1;i<=6;i++){await touch('touchMove',[[a[0]+(b[0]-a[0])*i/6,a[1]+(b[1]-a[1])*i/6]]);await p.waitForTimeout(25)}await touch('touchEnd',[]);await p.waitForTimeout(60)};
 await p.locator('#kb .tool [data-v=clip]').tap();await p.waitForTimeout(120);await shot('a0'+D);
 await paste('#cpaste','田中さん、明日の会議は10:30から３階の会議室です。\n資料は https://example.com/a?b=1 にあります。遅れるときは連絡してください。');await p.waitForTimeout(350);
 let l=await chips();console.log(l.map(q=>q.t).join('|'));await shot('a1'+D);
 const at=t=>{const q=l.find(q=>q.t===t);if(!q)throw new Error('没有 '+t);return[q.x,q.y]};
 await slide(at('会議'),at('会議室'));l=await chips();console.log('按住滑：',l.filter(q=>q.on).map(q=>q.t).join(''));await p.waitForTimeout(250);await shot('a2'+D);
 await slide(at('10:30'),at('から'),0);l=await chips();console.log('从选中的开始滑=取消：',l.filter(q=>q.on).map(q=>q.t).join(''));
 await p.locator('[data-k=wi]').tap();console.log('输入框：',await note());
 await p.$eval('.chips',e=>e.scrollTop=999);l=await chips();await p.touchscreen.tap(...at('連絡'));await p.waitForTimeout(300);console.log('点一个：',(await chips()).filter(q=>q.on).map(q=>q.t).join(''),'释义条：',await p.locator('.strip .zh').textContent());
 await p.locator('[data-k=wa]').tap();await p.locator('[data-k=wi]').tap();console.log('全选输入一字不差：',(await note()).endsWith('田中さん、明日の会議は10:30から３階の会議室です。\n資料は https://example.com/a?b=1 にあります。遅れるときは連絡してください。'));
 await p.locator('[data-k="p:clip"]').tap();await p.waitForTimeout(80);
 await paste('#cpaste','我明天下午三点有个面试，结束以后再联系你，好吗？OK, see you then!');await p.waitForTimeout(300);l=await chips();console.log(l.map(q=>q.t).join('|'));await slide(at('明天'),at('三'));console.log('中文：',(await chips()).filter(q=>q.on).map(q=>q.t).join(''));await shot('a3'+D);
 /* 长文：竖着滑翻页，按住往下拖到底会自动翻 */
 await p.locator('[data-k="p:clip"]').tap();await paste('#cpaste','今日はとても天気がいいので、公園まで散歩に行きました。'.repeat(8));await p.waitForTimeout(500);l=await chips();
 const box=await p.locator('.chips').boundingBox();await slide([100,box.y+box.height-20],[100,box.y+15],0);console.log('竖滑翻页：',await p.$eval('.chips',e=>e.scrollTop|0),'选中',(await chips()).filter(q=>q.on).length);
 await p.$eval('.chips',e=>e.scrollTop=0);await touch('touchStart',[[30,box.y+25]]);await p.waitForTimeout(260);await touch('touchMove',[[200,box.y+box.height-8]]);await p.waitForTimeout(900);await touch('touchEnd',[]);console.log('拖到底自动翻：',await p.$eval('.chips',e=>e.scrollTop|0),'选中',(await chips()).filter(q=>q.on).length);await shot('a4'+D);
 await p.locator('[data-k="p:clip"]').tap();await p.waitForTimeout(80);await shot('a5'+D);console.log('条数',await p.locator('.cl').count());
 const b=await p.locator('.cl .g').first().boundingBox();await touch('touchStart',[[b.x+40,b.y+20]]);await p.waitForTimeout(550);await touch('touchEnd',[]);await p.waitForTimeout(80);await shot('a6'+D);await p.locator('.menu [data-m=phr]').tap();
 console.log('存成常用语',await p.evaluate(()=>Store.all('phr').length),'没有误打出来',(await note()).split('今日はとても').length-1);
 await touch('touchStart',[[b.x+40,b.y+20]]);await p.waitForTimeout(550);await touch('touchEnd',[]);await p.waitForTimeout(60);await p.locator('.menu [data-m=del]').tap();await p.waitForTimeout(60);console.log('删一条后',await p.locator('.cl').count(),'备份里有剪贴板吗',await p.evaluate(()=>Store.dump().includes('面试')));
 await p.locator('.cl .g').first().tap();console.log('整条：',(await note()).endsWith('see you then!'));
 await p.evaluate(()=>{showTab('me');ACT.ai()});await p.evaluate(()=>{const e=document.querySelector('#apik');e.disabled=false;const d=new DataTransfer();d.setData('text/plain','sk-secret');e.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true}))});console.log('密钥没进剪贴板：',await p.evaluate(()=>!localStorage.getItem('tubai.clip').includes('sk-secret')));
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
