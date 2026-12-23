/* 英语背词、三语词典。node t33.js [d] [宽] [高] */
const {start}=require('./t.js');const d=process.argv[2]==='d'?'d':'',w=+process.argv[3]||375,h=+process.argv[4]||695;
(async()=>{
  const x=await start({skip:1,dark:!!d,w,h,mock:1});const {p,shot,typ,cands}=x;let bad=0;const ok=(t,v,i='')=>{if(!v)bad++;console.log(v?'ok':'坏',t,v?'':JSON.stringify(i))};const T=d+(w===375?'':w);
  await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));await p.evaluate(()=>setCfg('auto',false));
  // 词书
  await p.locator('[data-a="book"]').first().tap();await p.waitForSelector('[data-v="cet4"]');await p.waitForTimeout(300);await p.evaluate(()=>{const b=$$('.over .body').pop();b.scrollTop=1e4});await shot('eb1'+T);
  const rows=await p.$$eval('.over [data-a="pickBook"]',l=>l.map(b=>b.innerText.replace(/\n/g,' ')));console.log(rows.join(' | '));ok('8 本英语词书',rows.length===13,rows.length);
  await p.locator('[data-v="cet4"][data-a="pickBook"]').tap();await p.waitForTimeout(500);await shot('eb2'+T);ok('首页换成四级',/英语四级　第 1 课/.test(await p.$eval('#p-learn',e=>e.innerText)));
  ok('语法还在',(await p.$eval('#p-learn .t4',e=>e.innerText)).length>0);
  // 一课
  await p.locator('[data-a="lesson"]').tap();await p.waitForSelector('.ls .cw');await shot('el1'+T);
  const seen={};let n=0,fails=0;const kinds=new Set();
  for(;n<90;n++){
    const st=await p.evaluate(()=>{const o=$$('.over').pop();if(o.querySelector('#fe'))return{t:'end'};if(o.querySelector('#qi')&&!o.querySelector('.fb'))return{t:'spell',q:o.querySelector('.ls').innerText.replace(/\s+/g,' ').slice(0,120)};if(o.querySelector('.ans')&&!o.querySelector('.fb'))return{t:'ans',q:o.querySelector('.q').innerText.replace(/\s+/g,' ').slice(0,80),o:[...o.querySelectorAll('.ans button')].map(b=>b.innerText)};if(o.querySelector('.card'))return{t:'intro',w:o.querySelector('.cw').innerText,h:o.querySelector('.ls').scrollHeight-o.querySelector('.ls').clientHeight};return{t:'?'}});
    if(st.t==='end')break;
    if(st.t==='intro'){seen[st.w]=1;if(st.h>1){fails++;console.log('介绍卡放不下',st)}await p.locator('.over #fn').last().tap()}
    else if(st.t==='ans'){const k=st.q.slice(0,6);if(!kinds.has(k)){kinds.add(k);console.log(st.q,'//',st.o.join(' / '));await shot('eq'+kinds.size+T)}
      const r=await p.evaluate(()=>{const o=$$('.over').pop();const b=[...o.querySelectorAll('.ans button')];b[0].click();const i=b.findIndex(z=>z.classList.contains('ok'));return i});await p.waitForTimeout(30);await p.locator('.over #fn').last().tap()}
    else if(st.t==='spell'){
      const lang=await p.evaluate(()=>KB.lang());if(lang!=='en')ok('拼写时是英文键盘',0,lang);
      const hint=await p.$eval('.over .ltr',e=>e.innerText);const ans=await p.evaluate(q=>q,0);
      if(!kinds.has('spell')){kinds.add('spell');console.log(st.q);await p.locator('#kb [data-k="lang"]').tap();await p.waitForTimeout(100);ok('不能换语言',await p.evaluate(()=>KB.lang())==='en');
        await typ('zz');ok('没有候选帮忙',(await cands()).length===0||(await cands()).join()==='zz',await cands());await shot('es1'+T);await p.locator('.over #fn').last().tap();await p.waitForTimeout(80);ok('打错会对比',await p.locator('.cmp .er').count()>0);await shot('es2'+T);await p.locator('.over #fn').last().tap()}
      else{await p.locator('.over #qs').last().tap();await p.waitForTimeout(40);await p.locator('.over #fn').last().tap()}
    }else{ok('不认识的画面',0);break}
    await p.waitForTimeout(25);
  }
  ok('一课能做完',n<90,n);await shot('ee'+T);console.log('步数',n,'题型',[...kinds].join('、'));ok('介绍卡都放得下',!fails);
  const srs=await p.evaluate(()=>Store.all('srs').map(x=>x[0]).filter(k=>k.startsWith('e:')).length);ok('记进复习',srs===8,srs);
  await p.locator('.over #fe').tap();await p.waitForTimeout(200);await p.evaluate(()=>{while(stack.length)closeTop(true)});
  // 自己拼对
  await p.evaluate(()=>Lesson.one('e:beautiful'));await p.waitForSelector('.over .ls');
  const good=await p.evaluate(async()=>{const q=(await eng('quiz','e:beautiful'));return q.map(x=>x.t).join()});console.log('题目',good);
  await p.evaluate(()=>{while(stack.length)closeTop(true)});await p.evaluate(async()=>{const q=(await eng('quiz','e:beautiful',['spell']));Lesson.run({title:'x',steps:q,kind:'r'})});await p.waitForSelector('#qi');await typ('beautiful');await p.locator('.over #fn').last().tap();await p.waitForTimeout(100);ok('拼对算对',(await p.$eval('.fb',e=>e.innerText)).startsWith('对了'));
  await p.evaluate(()=>{while(stack.length)closeTop(true)});
  // 单词页
  for(const [k,nm] of [['e:receive','wr'],['e:go','wg'],['可愛い|かわいい','wk'],['学校|がっこう','ws'],['食べる|たべる','wt']]){await p.evaluate(k=>openWord(k),k);await p.waitForSelector('.over .tabs.stick');await p.waitForTimeout(120);await shot(nm+T);const t=await p.$eval('.over .ce',e=>e.innerText.replace(/\s+/g,' '));console.log(k,t.slice(0,170));const o=await p.$eval('.over .body',e=>[e.scrollHeight-e.clientHeight,e.scrollWidth-e.clientWidth]);ok('一屏放下 '+k,o[0]<=1&&o[1]<=0,o);
    if(k==='可愛い|かわいい'){const l=p.locator('.tri .lk').first();ok('英语能点',await l.count()>0);await l.tap();await p.waitForTimeout(250);ok('跳到英语页',await p.evaluate(()=>$$('.over').pop().querySelector('h1').textContent)==='英语单词');for(const t of ['ja','mem','rel']){const b=p.locator('.over').last().locator(`[data-a="wsec"][data-v="${t}"]`);if(await b.count()){await b.tap();await p.waitForTimeout(60);if(t!=='rel')await shot('wc_'+t+T)}}}
    await p.evaluate(()=>{while(stack.length)closeTop(true)})}
  // 查词典
  for(const q of ['喜欢','cute','kawaii','かわいい','recieve','went','学校','sake']){await p.evaluate(q=>openDict(q),q);await p.waitForTimeout(260);const r=await p.$eval('#dres',e=>[...e.children].slice(0,14).map(c=>c.classList.contains('sec')?'【'+c.innerText+'】':(c.querySelector('.wr')||c).cloneNode(true)).map(c=>typeof c==='string'?c:(c.querySelectorAll('rt').forEach(r=>r.remove()),c.textContent)).join(' '));console.log(q,'→',r);if(q==='喜欢'||q==='cute')await shot('dq_'+(q==='cute'?'e':'z')+T);await p.evaluate(()=>{while(stack.length)closeTop(true)})}
  await p.evaluate(()=>showTab('words'));await p.waitForTimeout(250);await shot('wl'+T);
  console.log('错误',x.errs.length,x.errs.slice(0,4));console.log(bad?'有 '+bad+' 个坏的':'全部 ok');await x.b.close();process.exit(bad||x.errs.length?1:0);
})().catch(e=>{console.log(e);process.exit(1)});
