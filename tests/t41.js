/* 安装包里的软件：第一次打开、装键盘、返回键、跳转、朗读、存档、AI */
const A=require('./apk.js');
(async()=>{
  let bad=0;const ok=(t,v,i='')=>{if(!v)bad++;console.log(v?'ok':'坏',t,v?'':JSON.stringify(i))};
  const part=process.argv[2]||'1';const x=await A.open(part==='1'?{fresh:1,state:0}:{});const {p,shot}=x;
  const back=()=>p.evaluate(()=>TubaiNative.back());
  if(part==='1'){
  await p.waitForSelector('#boot',{timeout:9000});
  /* 开场：一直点到选项 */
  const T0=Date.now();let n=0;while(Date.now()-T0<25000&&await p.evaluate(()=>{const B=$('#boot');if(!B)return 0;const b=[...B.querySelectorAll('.opts button')].find(x=>x.offsetParent);if(b)b.click();else $('img',B)?.click();return 1})){n++;await p.waitForTimeout(90)}
  await p.waitForTimeout(700);ok('开场走完，来到装键盘',/把键盘装进手机/.test(await p.evaluate(()=>document.body.innerText)),n);await shot('a1');
  ok('第二步先不能点',await p.locator('[data-s="2"]').isDisabled());
  await p.locator('[data-s="1"]').tap();await p.waitForTimeout(1200);ok('打开系统设置',await p.evaluate(()=>__log.some(l=>l[0]==='imeSettings')));ok('回来后第二步能点',!await p.locator('[data-s="2"]').isDisabled());await shot('a2');
  await p.locator('[data-s="2"]').tap();await p.waitForTimeout(1200);ok('装好了',await p.locator('[data-s="3"]').count()===1);await shot('a3');
  const fit=await p.evaluate(()=>{const e=[...document.querySelectorAll('[data-s]')].pop().getBoundingClientRect();return[e.bottom,innerHeight,document.documentElement.scrollWidth]});ok('一屏放得下',fit[0]<=fit[1]&&fit[2]<=375,fit);
  ok('返回键关掉这页',await back()===1&&await p.evaluate(()=>stack.length)===0);ok('首页再按返回就退出',await back()===0);
  await shot('a4');
  /* 我的：键盘状态、备份 */
  await p.evaluate(()=>showTab('me'));await p.waitForTimeout(200);let t=await p.evaluate(()=>$('#main').innerText);ok('我的：键盘已经装好',/键盘已经装好/.test(t));ok('没有录音下载',!/录音下载/.test(t),t);await shot('a5');
  ok('返回键回到学习页',await back()===1&&await p.evaluate(()=>tab)==='learn');
  await p.evaluate(()=>ACT.book());await p.waitForTimeout(700);t=await p.evaluate(()=>stack.at(-1).el?.innerText||document.body.innerText);ok('词书页没有下载',!/下载后存在|下载录音/.test(t)&&/都已经装在里面/.test(t),t.slice(-200));await back();
  await p.evaluate(()=>ACT.backup());await p.waitForTimeout(200);await shot('a6');await p.locator('#bf').tap();await p.waitForTimeout(200);
  const f=await p.evaluate(()=>Object.entries(__files)[0]);ok('存成文件',f&&/^兔白存档-\d{4}-\d\d-\d\d\.json$/.test(f[0])&&JSON.parse(f[1]),f&&f[0]);
  ok('存档里没有密钥',!/sk-/.test(f[1]));
  /* 旧手机上的存档，拿到没有这条记录的新手机上 */
  await p.evaluate(()=>{const o=JSON.parse(Store.dump());o.fav['猫|ねこ']={v:1,t:Date.now()-9e8};window.__load=JSON.stringify(o)});
  await p.locator('#bo').tap();await p.waitForTimeout(300);ok('从文件恢复',await p.evaluate(()=>!!Store.get('fav','猫|ねこ')));
  }else{let t;await p.waitForSelector('#boot',{state:'detached',timeout:20000});
  /* 从键盘点过来 */
  for(const [r,q] of [['word:猫|ねこ',/ねこ/],['dic',/词典|查/],['kana',/五十音|あ/],['set',/键盘/],['edit',/键盘/],['slang',/流行语/],['tour',/教程/],['cn',/不会读/],['newphr',/常用语/],['rev',/./],['setup',/装进手机/],['ai',/API/]]){
    await p.evaluate(r=>TubaiNative.go(r),r);await p.waitForTimeout(350);t=await p.evaluate(()=>stack.length?[...document.querySelectorAll('.over')].pop()?.innerText||document.body.innerText:$('#main').innerText);ok('跳到 '+r,q.test(t),t.slice(0,120));let k=0;while(k++<6&&await back()===1)await p.waitForTimeout(30)}
  await p.evaluate(()=>TubaiNative.go('slang'));await p.waitForTimeout(300);ok('流行语页没有「联网找」',await p.locator('#snet').count()===0);await shot('a7');await back();
  /* 朗读走手机语音 */
  await p.evaluate(()=>Voice.en('hello'));await p.waitForTimeout(80);ok('英语用手机语音',await p.evaluate(()=>__log.some(l=>l[0]==='speak'&&l[2]==='en')));
  await p.evaluate(()=>{ACT.voices()});await p.waitForTimeout(250);await shot('a8');while(await back()===1);
  /* AI 设置：真的存下来，重开还在 */
  await p.evaluate(()=>ACT.ai());await p.waitForTimeout(300);await shot('a9');t=await p.evaluate(()=>document.body.innerText);
  await p.evaluate(()=>TubaiNative.saveApi(JSON.stringify({type:'openai',key:'k',model:'m',url:'https://bad.example'})));await p.evaluate(()=>TubaiNative.resume());ok('回到前台会重新读密钥',await p.evaluate(()=>TubaiNative.api.type)==='openai');
  while(await back()===1);
  const e=await p.evaluate(async()=>{try{await AI.ask([{role:'user',content:'hi'}],()=>{});return'没报错'}catch(e){return AI.errText(e)}});ok('密钥错了有说明',e&&e!=='没报错',e);console.log('  提示：',e);
  /* 换深浅色、换主题 */
  await p.evaluate(()=>TubaiNative.setDark(true));await p.waitForTimeout(120);const d=await p.evaluate(()=>[document.documentElement.classList.contains('dark'),__bar]);ok('跟着手机变深色',d[0]===true&&d[1][1]===true,d);await shot('a10');
  }
  console.log('错误',x.errs.length,x.errs.slice(0,4));console.log(bad?'有 '+bad+' 个坏的':'全部 ok');await A.done();process.exit(bad||x.errs.filter(e=>!/TUNNEL/.test(e)).length?1:0);
})().catch(async e=>{console.log(e);await A.done();process.exit(1)});
