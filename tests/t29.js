/* 全屏流行语卡：按钮、返回手势、从别处打开、屏幕变化。node t29.js [d] [宽] [高] */
const {start}=require('./t.js');
const [,,d,w,h]=process.argv;
(async()=>{
  const x=await start({skip:1,mock:1,dark:d==='d',w:+w||375,h:+h||695});const {p}=x;
  const ok=(n,v)=>{console.log(v?'ok':'坏',n);if(!v)process.exitCode=1};
  await p.waitForSelector('#boot',{state:'detached'});await p.waitForSelector('.wsl b');
  const open=()=>p.locator('.glass').count(),word=()=>p.locator('.glass .cw').textContent(),wait=t=>p.waitForTimeout(t);
  const first=await p.locator('.wsl b').textContent();
  await p.locator('.wsl').tap();await wait(300);
  ok('点小组件打开的是同一个词',await word()===first);
  const g=await p.evaluate(()=>{const b=$('.glass').getBoundingClientRect(),c=$('.glass .cc').getBoundingClientRect(),bf=getComputedStyle($('.glass')).backdropFilter;return{full:b.top===0&&Math.abs(b.bottom-innerHeight)<1,mid:Math.abs((c.left+c.right)/2-innerWidth/2)<2,bf}});
  ok('铺满整个屏幕、词在正中、后面雾化 '+JSON.stringify(g),g.full&&g.mid&&/blur/.test(g.bf));
  const pos=()=>p.evaluate(()=>$('.glass .go').getBoundingClientRect().top);
  const y0=await pos();let same=true;const seen=new Set([first]);
  for(let i=0;i<89;i++){await p.evaluate(()=>$('.glass [data-s=next]').click());if(await pos()!==y0)same=false;seen.add(await word())}
  ok('「下一个」的位置一直不动，90 个都翻得到 '+seen.size,same&&seen.size===90);
  await p.locator('.glass [data-s=fav]').tap();ok('收藏',await p.locator('.glass [data-s=fav]').textContent()==='已收藏');
  await p.locator('.glass [data-s=fav]').tap();ok('取消收藏',await p.locator('.glass [data-s=fav]').textContent()==='收藏');
  await p.locator('.glass [data-s=fav]').tap();const fw=await word();
  ok('来源是网址',/^https:/.test(await p.locator('.glass .ft a').getAttribute('href')));
  await p.locator('.glass [data-s=say]').tap();await p.locator('.glass [data-s=ex]').tap();await wait(300);
  await p.goBack();await wait(400);ok('手机返回手势：只关卡片，回到首页',await open()===0&&await p.locator('.wsl').isVisible()&&await p.locator('#nav').isVisible());
  await p.locator('.wsl').tap();await wait(250);await p.locator('[data-s=all]').tap();await p.waitForSelector('.sly');ok('「全部」打开列表，卡片关了',await open()===0);
  await p.locator('#sres .row .wr').nth(3).tap();await wait(300);ok('从列表打开',await open()===1);
  await p.locator('[data-s=all]').tap();await wait(300);ok('再点「全部」回到列表，不会叠两层',await open()===0&&await p.evaluate(()=>stack.length)===1);
  await p.locator('.over .back').tap();await wait(300);
  await p.evaluate(()=>{showTab('words');ACT.wtab('fav')});await wait(400);await p.locator('#list .row').first().tap();await wait(300);ok('从收藏里打开 '+fw,await word()===fw);
  await p.locator('.glass .back').tap();await wait(300);
  await p.evaluate(()=>showTab('type'));await wait(300);await p.locator('#kb').getByText('更多',{exact:true}).first().tap();await wait(400);
  await p.locator('[data-p=slang1]').tap();await wait(350);ok('从键盘「更多」打开，键盘收起',await open()===1&&!await p.evaluate(()=>KB.visible()));
  await p.locator('.glass .back').tap();await wait(350);ok('关掉以后键盘回来',await p.evaluate(()=>KB.visible()));
  await p.evaluate(()=>{showTab('learn')});await p.evaluate(()=>ACT.slangOne('ドパガキ'));await wait(300);
  const fits=()=>p.evaluate(()=>{const b=$('.gc');return b.scrollHeight<=b.clientHeight+1});
  await p.setViewportSize({width:360,height:560});await wait(300);ok('屏幕变矮会自己收紧 z='+await p.evaluate(()=>$('.gc').style.getPropertyValue('--z')),await fits());
  await p.setViewportSize({width:412,height:860});await wait(300);ok('变高会放大回来 z='+await p.evaluate(()=>$('.gc').style.getPropertyValue('--z')),await fits()&&await p.evaluate(()=>$('.gc').style.getPropertyValue('--z'))==='1');
  await p.evaluate(()=>closeTop(true));
  /* 单词页切到别的栏，字不会被压到最小 */
  await p.setViewportSize({width:375,height:695});await p.evaluate(async()=>openWord((await keysOf(3))[40]));await p.waitForSelector('.card .cw');await wait(300);
  const z=()=>p.evaluate(()=>$('.over .body').style.getPropertyValue('--z'));const z1=await z();
  for(const k of ['mem','conj','ex','rel']){const b=p.locator(`[data-a=wsec][data-v=${k}]`);if(await b.count()){await b.tap();await wait(200)}}
  ok('单词页换栏，字号不变 '+z1+' '+await z(),z1===await z());
  await p.locator('[data-a=wsec][data-v=mean]').tap();await p.locator('[data-a=sayW]').tap();await wait(200);
  console.log(x.errs);if(x.errs.length)process.exitCode=1;await x.b.close();
})().catch(e=>{console.error(e);process.exit(1)});
