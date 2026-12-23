/* 打字偏好：中文键盘里挑字拼「欧坤」，之后打 ok */
const {start}=require('./t.js');(async()=>{const x=await start({skip:1,hash:'#type'});const {p,shot}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 await p.evaluate(()=>KB.setLang('zh'));await p.waitForTimeout(150);
 await x.typ('ok');console.log('先',(await x.cands()).join(' '));await p.locator('#kb [data-k="del"]').tap();await p.locator('#kb [data-k="del"]').tap();
 const pick=async t=>{for(let i=0;i<1;i++){const n=await p.$$eval('.cand [data-c]',(l,t)=>{const b=l.find(b=>{const c=b.cloneNode(true);c.querySelectorAll('rt').forEach(x=>x.remove());return c.textContent===t});return b?b.dataset.c:-1},t);if(n<0)throw new Error('no '+t);await p.locator(`.cand [data-c="${n}"]`).tap();await p.waitForTimeout(130)}};
 await x.typ('oukun');await pick('欧');await pick('坤');await p.waitForTimeout(200);console.log('记下',await p.evaluate(()=>JSON.stringify(Store.all('uw').map(x=>x.slice(0,2)))));
 await x.typ('ok');console.log('后',(await x.cands()).join(' '));await shot('95ok');await pick('欧坤');
 await x.typ('meng');await pick('萌');await x.typ('jiang');await pick('酱').catch(async()=>{await pick('将')});await p.waitForTimeout(150);console.log(await p.evaluate(()=>JSON.stringify(Store.all('uw').map(x=>[x[0],x[1].n]))));
 await p.reload();await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));await p.evaluate(()=>KB.setLang('zh'));await p.waitForTimeout(150);await x.typ('ok');console.log('重开后',(await x.cands()).join(' '));
 await p.evaluate(()=>ACT.uw());await p.waitForTimeout(200);await shot('96uw');await p.locator('.over [data-d]').first().tap();console.log('删后',await p.evaluate(()=>Store.all('uw').length));
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
