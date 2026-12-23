/* 流行语：年份、排序、首页轮换 */
const {start}=require('./t.js');const [,,d,w,h]=process.argv;const T=d==='d'?'d':'l';
(async()=>{const x=await start({skip:1,mock:1,dark:d==='d',w:+w||390,h:+h||780});const {p,shot}=x;const ok=(n,v)=>{console.log(v?'ok':'坏',n);if(!v)process.exitCode=1};
 await p.waitForSelector('#boot',{state:'detached'});const cur=()=>p.locator('.wsl b').textContent();await p.waitForSelector('.wsl b');await shot('s1'+T);
 const seen=[await cur()];for(let i=0;i<4;i++){await p.waitForTimeout(720);await p.locator('.wc').first().tap();await p.waitForTimeout(150);await p.locator('.over .back').tap();await p.waitForTimeout(250);seen.push(await cur())}
 ok('每次回来都不一样 '+seen.join(' '),new Set(seen).size===5);await p.waitForTimeout(720);
 await p.locator('.wsl').tap();await p.waitForTimeout(250);const o=await p.locator('.glass .cw').textContent();ok('点开的就是那个 '+o,o===seen[4]);await shot('s2'+T);await p.locator('.glass [data-s=next]').tap();const o2=await p.locator('.glass .cw').textContent();
 await p.locator('.glass .back').tap();await p.waitForTimeout(300);const c=await cur();ok('关掉后换了 '+c,c!==o&&c!==o2);
 await p.evaluate(()=>openSlang());await p.waitForSelector('.sly');await p.waitForTimeout(150);await shot('s3'+T);const ys=await p.$$eval('.sly',l=>l.map(e=>e.firstChild.textContent+(e.querySelector('em')?.textContent||'')));console.log(ys.join(' | '));
 const n=ys.map(y=>+y.slice(0,4));ok('从新到老 '+n.length+' 段',n.every((v,i)=>!i||n[i-1]>=v)&&n[0]===2026&&n.at(-1)===1979);
 await p.evaluate(()=>{$('#sres').scrollTop=$('#sres').scrollHeight});await p.waitForTimeout(100);await shot('s4'+T);
 await p.evaluate(()=>ACT.slangOne('チョベリバ'));await p.waitForTimeout(250);await shot('s5'+T);ok('老古董写清楚 '+await p.locator('.yr').textContent(),/1996.*老古董/.test(await p.locator('.yr').textContent()));
 for(const v of['激おこぷんぷん丸','2026']){await p.evaluate(()=>{if($('.glass'))closeTop(true)});}
 await p.evaluate(()=>{const q=$('#sq');q.value='2013';q.dispatchEvent(new Event('input'))});ok('能搜年份',await p.$$eval('#sres .row .wr',l=>l.length)===3);
 await p.evaluate(()=>{const q=$('#sq');q.value='';q.dispatchEvent(new Event('input'))});await p.locator('#snet').tap();await p.waitForTimeout(400);ok('没年份的排最后',(await p.$$eval('.sly',l=>l.at(-1).textContent))==='年份没查到');
 const long=await p.evaluate(async()=>{const r=[];for(const w of await slang()){const b=$('.wsl');b.innerHTML=slTile(w);const z=b.getBoundingClientRect();if(b.scrollHeight>b.clientHeight+1||b.scrollWidth>b.clientWidth+1)r.push(w.w)}return r});ok('小格子都放得下 '+long,!long.length);
 console.log(x.errs);if(x.errs.length)process.exitCode=1;await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
