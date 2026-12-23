/* 安装包里的键盘（别的 App 里弹出来的那个） */
const A=require('./apk.js');
(async()=>{
  let bad=0;const ok=(t,v,i='')=>{if(!v)bad++;console.log(v?'ok':'坏',t,v?'':JSON.stringify(i))};
  const x=await A.open({ime:1});const {p,typ,cands,pick,text,shot}=x;
  await p.waitForFunction(()=>window.__log.some(l=>l[0]==='ready')&&Eng.ready('all'),null,{timeout:20000});await p.waitForTimeout(400);
  const reset=async(t='',k={})=>{await p.evaluate(([t,k])=>{__f.t=t;__f.s=__f.e=t.length;__start(k)},[t,k]);await p.waitForTimeout(80)};
  const same=()=>p.evaluate(()=>IME.box.value===__f.t&&IME.box.selectionStart===__f.s);
  const tapk=async(k,n=1)=>{for(let i=0;i<n;i++)await p.locator(`#kb [data-k="${k}"]`).first().tap();await p.waitForTimeout(90)};
  ok('只露出键盘',await p.evaluate(()=>getComputedStyle($('#main')).display==='none'&&getComputedStyle($('#nav')).display==='none'&&!$('#boot')));
  ok('上面是透明的',await p.evaluate(()=>getComputedStyle(document.body).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle($('#app')).backgroundColor==='rgba(0, 0, 0, 0)'));
  const h=await p.evaluate(()=>[__h,$('#kb').getBoundingClientRect().bottom,innerHeight]);ok('报了高度，贴着底',h[0]>250&&h[0]<420&&Math.abs(h[1]-h[2])<1,h);
  await shot('k1');
  await reset();await typ('neko');await pick('猫');ok('打猫',await text()==='猫',await text());
  await typ('keaii');await pick('可愛い');ok('中文打日语',await text()==='猫可愛い',await text());
  ok('记成不会读',await p.evaluate(()=>Know.state('かわいい|かわいい')==='cn'));
  await p.waitForTimeout(120);ok('两边一致',await same());
  await tapk('del');await p.waitForTimeout(80);ok('删一个字',await text()==='猫可愛',await text());
  await reset('好👨‍👩‍👧');await tapk('del');ok('表情一次删掉',await text()==='好',await text());
  await reset('abcdef');await p.evaluate(()=>{for(let i=0;i<5;i++)IME.box.setRangeText('',IME.box.selectionStart-1,IME.box.selectionStart,'end')});await p.waitForTimeout(120);ok('连着删不乱',await text()==='a'&&await same(),await text());
  /* 光标在中间，选中一段 */
  await reset('今天很好');await p.evaluate(()=>__caret(2));await p.waitForTimeout(90);await typ('neko');await pick('猫');ok('光标在中间插入',await text()==='今天猫很好',await text());
  await p.evaluate(()=>{__f.t='私は学生です';__caret(2,4)});await p.waitForTimeout(500);
  ok('选中的词，释义条有意思',/学生/.test(await p.$eval('.strip',e=>e.innerText)),await p.$eval('.strip',e=>e.innerText));
  /* 空格滑动移光标 */
  await reset('あいうえお');const sp=await p.locator('#kb [data-k="sp"]').boundingBox();
  await p.evaluate(([x,y])=>{const b=document.querySelector('#kb [data-k="sp"]'),f=(t,X)=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,clientX:X,clientY:y,button:t==='pointermove'?-1:0}));f('pointerdown',x);f('pointermove',x-13);f('pointermove',x-25);f('pointerup',x-25)},[sp.x+sp.width/2,sp.y+10]);
  await p.waitForTimeout(120);ok('空格滑两下，光标左移两格',await p.evaluate(()=>__f.s)===3,await p.evaluate(()=>__f.s));
  /* 有的 App 会不停重连 */
  await reset('あ');await typ('ne');await p.evaluate(()=>__start({},true));await p.waitForTimeout(80);ok('重连不清掉正在拼的字母',await p.evaluate(()=>KB.raw())==='ne');await typ('ko');await pick('猫');ok('接着拼完',await text()==='あ猫',await text());
  await p.evaluate(()=>KB.openPanel('emoji'));await p.waitForTimeout(80);await p.evaluate(()=>__start({},true));ok('重连不关面板',/emoji|kao/.test(await p.evaluate(()=>KB.panel())));await p.evaluate(()=>KB.openPanel(''));
  /* 换语言，英文自动空格、改错 */
  await reset();await tapk('lang',2);ok('换到英文',await p.evaluate(()=>KB.lang())==='en');
  await typ('recieve');let l=await cands();ok('英文第一个是原样，第二个是改正',l[0]==='recieve'&&l[1]==='receive',l);await pick('recieve');await p.waitForTimeout(250);
  ok('打错了给改法',await p.locator('.strip.fx, .strip .fx').count()>0);await p.locator('[data-p="fx"][data-v="0"]').tap();await p.waitForTimeout(120);ok('点了改正',await text()==='receive ',await text());
  await tapk('t:,');ok('标点收回空格',await text()==='receive,',await text());
  /* 网址框：直接是英文，选词不加空格，不改平时的语言 */
  await tapk('lang');ok('平时是日语',await p.evaluate(()=>cfg('lang'))==='ja');
  await reset('',{kind:'url'});ok('网址框是英文键盘',await p.evaluate(()=>KB.lang())==='en');await typ('hello');await pick('hello');ok('不加空格',await text()==='hello',await text());
  await reset('');ok('回到普通框还是日语',await p.evaluate(()=>KB.lang())==='ja');
  /* 数字框 */
  await reset('',{kind:'num'});ok('数字框直接出数字',await p.evaluate(()=>KB.panel())==='num');await tapk('t:1');await tapk('t:5');ok('打数字',await text()==='15',await text());
  /* 密码框 */
  await reset('',{kind:'pass',priv:true});await shot('k2');ok('密码框没有释义条',await p.evaluate(()=>getComputedStyle($('.strip')).display)==='none');
  const before=await p.evaluate(()=>JSON.stringify([localStorage['tubai.hist'],localStorage['tubai.uw'],localStorage['tubai.raw'],localStorage['tubai.rd']]));
  for(const c of'abc')await tapk('c:'+c);ok('密码直接打出去',await text()==='abc',await text());await tapk('sh');await tapk('c:x');ok('大写',await text()==='abcX',await text());
  await tapk('del');await p.waitForTimeout(60);ok('密码能删',await text()==='abc',await text());
  ok('密码什么都没记',before===await p.evaluate(()=>JSON.stringify([localStorage['tubai.hist'],localStorage['tubai.uw'],localStorage['tubai.raw'],localStorage['tubai.rd']])));
  await tapk('lang');ok('密码框不能换语言',await p.evaluate(()=>KB.lang())==='en');
  /* 无痕 */
  await reset('',{priv:true});const h0=await p.evaluate(()=>localStorage['tubai.hist']);await typ('inu');await pick('犬');ok('无痕输入不记',h0===await p.evaluate(()=>localStorage['tubai.hist'])&&await text()==='犬');
  /* 回车 */
  await reset('',{go:'发送'});ok('回车键写着发送',/发送/.test(await p.$eval('#kb [data-k="en"]',e=>e.innerText)));await shot('k3');await tapk('en');ok('按发送',await p.evaluate(()=>__enter)===1);
  /* 面板 */
  await reset();await p.locator('.tool [data-v="more"]').tap();await p.waitForTimeout(200);await shot('k4');ok('更多里能换输入法',await p.locator('[data-v="picker"]').count()===1);
  await p.locator('.body1 [data-v="calc"]').tap();await p.waitForTimeout(200);for(const k of['1','2','×','3'])await p.locator(`#kb [data-k="q:${k}"]`).tap();await p.locator('[data-p="ci"][data-v="r"]').tap();await p.waitForTimeout(80);ok('计算器结果打进去',await text()==='36',await text());
  await p.evaluate(()=>IME.clip('東京都新宿区高田馬場1-2-3'));await p.evaluate(()=>KB.openPanel('clip'));await p.waitForTimeout(100);ok('别处复制的进了剪贴板',/高田馬場/.test(await p.$eval('.body1',e=>e.innerText)));
  await p.locator('[data-p="pickw"]').first().tap();await p.waitForTimeout(400);await p.locator('.chips [data-w]').nth(1).tap();await p.waitForTimeout(100);await tapk('wi');ok('选词输入',(await text()).length>2,await text());
  /* 去软件 */
  await reset();await typ('neko');await p.waitForTimeout(150);await p.locator('[data-p="study"]').tap();await p.waitForTimeout(100);ok('学习：打开软件的单词页',(await p.evaluate(()=>__open)).pop()==='word:猫|ねこ',await p.evaluate(()=>__open));
  for(const k of['dic','edit','kana','set','tour','rev','cn','slang']){await p.evaluate(()=>{__start();KB.openPanel('more')});await p.waitForTimeout(120);await p.locator(`.body1 [data-v="${k}"]`).first().tap();await p.waitForTimeout(30);ok('更多 '+k,(await p.evaluate(()=>__open)).pop()===k&&!await p.evaluate(()=>stack.length))}
  /* AI：没填和填了 */
  await reset('原来的字');await p.locator('[data-p="ai"]').tap();await p.waitForTimeout(200);await shot('k5');
  const kb=await p.evaluate(()=>[$('#kb').getBoundingClientRect().top,$('#ais').getBoundingClientRect().bottom,$('.kin').getBoundingClientRect().top,__h]);ok('AI 框没被挡',kb[0]>=0&&kb[1]<=kb[2]+1,kb);
  ok('AI 框不挤后面的 App',await p.evaluate(()=>__base<__h-100&&__base>250),await p.evaluate(()=>[__base,__h]));
  ok('没有自动读输入框',await p.$eval('#aiq',e=>e.value)==='');await p.locator('[data-ai="paste"]').tap();await p.waitForTimeout(80);ok('粘贴',await p.$eval('#aiq',e=>e.value)==='剪贴板里的话');
  await p.locator('#ais').tap();await p.waitForTimeout(300);ok('没填 API 时说清楚',/还没填 API/.test(await p.$eval('#aic',e=>e.innerText)),await p.$eval('#aic',e=>e.innerText));
  await p.evaluate(()=>{AI.close();TubaiNative.api={type:'deepseek',key:'sk-test',model:'deepseek-flash',url:'https://api.deepseek.com'}});await reset('原来的字');await p.locator('[data-p="ai"]').tap();await p.waitForTimeout(150);
  await p.locator('#aiq').tap();await typ('nihao');ok('AI 框里能打字',(await p.evaluate(()=>KB.target().id))==='aiq');await p.evaluate(()=>KB.flush());await p.locator('#ais').tap();await p.waitForTimeout(400);
  const rq=(await p.evaluate(()=>__log.filter(l=>l[0]==='http'))).pop();ok('请求经过安卓',rq&&rq[2]==='https://api.deepseek.com/chat/completions'&&rq[3].authorization==='Bearer sk-test'&&!JSON.stringify(rq[4]).includes('原来的字'),rq);
  await shot('k6');await p.locator('[data-ai="ins"]').first().tap();await p.waitForTimeout(150);ok('回答打进输入框',await text()==='原来的字はい。',await text());ok('框关了，接着能打',await p.evaluate(()=>$('#aibox').hidden&&KB.target()===IME.box));
  /* 收起、换输入法、横屏 */
  await p.locator('[data-p="hide"]').tap();ok('收起键盘',await p.evaluate(()=>__log.some(l=>l[0]==='hide')));
  await p.evaluate(()=>IME.stop());await reset('x');ok('再打开还好用',await p.evaluate(()=>KB.visible()));await typ('sora');await pick('空');ok('再打一个词',await text()==='x空',await text());
  await p.setViewportSize({width:780,height:331});await p.waitForTimeout(300);const w=await p.evaluate(()=>[__h,innerHeight,$('#kb').getBoundingClientRect().width]);ok('横屏不会占满',w[0]<w[1]*.78&&w[2]>770,w);await shot('k7');await p.evaluate(()=>{KB.openPanel('');AI.open()});await p.waitForTimeout(250);await shot('k8');const u=await p.evaluate(()=>[$('#aibox').getBoundingClientRect().top,innerHeight]);ok('横屏问 AI 也点得到',u[0]>=0,u);await p.locator('#ais').scrollIntoViewIfNeeded();const v=await p.evaluate(()=>[$('#ais').getBoundingClientRect().bottom,$('.kin').getBoundingClientRect().top]);ok('横屏能滑到发送',v[0]<=v[1]+1,v);await p.evaluate(()=>AI.close());
  await p.setViewportSize({width:375,height:740});await p.waitForTimeout(300);ok('转回来恢复',await p.evaluate(()=>__h)>250);
  /* 软件那边改了设置，键盘跟上；键盘打的词，软件那边看得到 */
  const y=await A.open({},x.c);await y.p.waitForSelector('#boot',{state:'detached',timeout:20000});await y.p.waitForTimeout(300);
  ok('软件看得到键盘记的词',await y.p.evaluate(()=>Know.state('かわいい|かわいい')==='cn'));
  await y.p.evaluate(()=>{setCfg('color','#39c5bb');setCfg('goal',16)});await p.waitForTimeout(200);ok('键盘跟着换主题色',await p.evaluate(()=>cfg('color'))==='#39c5bb');
  await p.evaluate(()=>{Store.set('phr','p1',{l:'地址',x:'東京',k:'dz',o:1})});await y.p.evaluate(()=>Store.set('phr','p2',{l:'邮箱',x:'a@b.c',k:'yx',o:2}));await p.waitForTimeout(150);
  ok('两边都写，谁也不丢',await p.evaluate(()=>phrases().length)===2&&await y.p.evaluate(()=>phrases().length)===2&&Object.keys(JSON.parse(await p.evaluate(()=>localStorage['tubai.phr']))).length===2);
  console.log('震动',await p.evaluate(()=>__tap),'错误',x.errs.length,x.errs.slice(0,3),y.errs.slice(0,3));
  console.log(bad?'有 '+bad+' 个坏的':'全部 ok');await A.done();process.exit(bad||[...x.errs,...y.errs].filter(e=>!/TUNNEL/.test(e)).length?1:0);
})().catch(async e=>{console.log(e);await A.done();process.exit(1)});
