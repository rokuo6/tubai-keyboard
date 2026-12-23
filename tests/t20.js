const {start}=require('./t.js');const D=process.argv[2]==='d'?'d':'';(async()=>{
 const x=await start({skip:1,hash:'#type',dark:!!D,w:+process.argv[3]||390,h:+process.argv[4]||780});const {p,shot,note}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 const h0=await p.$eval('#kb',e=>e.offsetHeight);await p.locator('#kb .tool [data-v=more]').tap();await p.waitForTimeout(120);await p.locator('#kb .mg [data-v=calc]').tap();await p.waitForTimeout(250);
 console.log('键盘高',h0,'计算器高',await p.$eval('#kb',e=>e.offsetHeight));
 const K=async s=>{for(const c of s)await p.locator(c==='<'?'#kb [data-k=del]':`#kb [data-k="q:${c==='('?'()':c}"]`).tap()};
 const see=()=>p.evaluate(()=>[document.querySelector('#cqv').innerText.replace('\n',' '),document.querySelector('#cqa').textContent+'→'+document.querySelector('#cqb').textContent,document.querySelector('#cqx').innerText.replace('\n',' | ')].join('   '));
 await K('12000÷3');console.log(await see());await shot('q1'+D);
 await p.locator('[data-p=ci][data-v=p]').tap();await p.locator('[data-p=ci][data-v=r]').tap();await p.locator('[data-p=ci][data-v=f]').tap();console.log('输入框：',await note());
 await K('=');console.log('按等于：',await see());await p.locator('[data-p=ci][data-v=p]').tap();console.log('等于之后还能放过程：',(await note()).endsWith('12000÷3=4000'));
 await K('+500');console.log('接着算：',await see());await K('C');console.log('清空：',await see());
 for(const[s,w]of[['1000+10%','1100'],['1000−10%','900'],['0.1+0.2','0.3'],['(1+2(×3','9'],['5÷0',''],['−3+5','2'],['2×−3','-1?'],['1234567×89','109876463'],['100<<','1'],['1..5','1.5'],['8÷','8'],['007','7'],['3+×4','12'],['50%','0.5']]){await K('C'+s);const t=await p.$eval('#cqv b',e=>e.textContent.replace(/[=,\s]/g,''));console.log(s,'→',t,t===w?'':'(想要 '+w+')')}
 await K('C4000');await p.locator('[data-p=cs]').tap();console.log('对调：',await see());await p.locator('[data-p=cs]').tap();await p.locator('#cqb').tap();await p.waitForTimeout(80);await shot('q2'+D);await p.locator('.menu [data-m=USD]').tap();console.log('换美元：',await see());await p.locator('#cqb').tap();await p.locator('.menu [data-m=JPY]').tap();console.log('两边选成一样会自动对调：',await see());
 await p.locator('[data-p=cs]').tap();await p.locator('#cqb').tap();await p.locator('.menu [data-m=CNY]').tap();
 await K('C0.05');await p.locator('#cqx').tap();await p.waitForTimeout(80);await shot('q3'+D);await p.locator('.menu [data-m=me]').tap();await K('1000');console.log('自己填的汇率：',await see());await p.locator('[data-p=cs]').tap();console.log('反过来：',await see());await p.locator('[data-p=cs]').tap();await p.locator('#cqx').tap();await p.locator('.menu [data-m=no]').tap();console.log('用回自带：',await see());
 /* 更新：AI 查到的离谱就不用 */
 for(const r of[0.0421,4.2]){await p.evaluate(r=>{AI.rate=async()=>({rate:r})},r);await p.locator('#cqx').tap();await p.locator('.menu [data-m=up]').tap();await p.waitForTimeout(150);console.log('查到',r,'：',await see(),'|',await p.locator('#toast').textContent())}
 /* 长按复制 */
 const c=await p.context().newCDPSession(p),b=await p.locator('[data-p=ci][data-v=r]').boundingBox(),n0=await note();await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+20,y:b.y+20}]});await p.waitForTimeout(520);await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(150);console.log('长按：',await p.locator('#toast').textContent(),'没有打进去',n0===await note(),'剪贴板里',await p.evaluate(()=>JSON.parse(localStorage.getItem('tubai.clip'))[0].x));
 await p.locator('#kb .cq [data-p=bk]').tap();await p.waitForTimeout(80);console.log('返回后有键盘',await p.locator('#kb [data-k="c:q"]').count());
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
