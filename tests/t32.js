/* 英文键盘。node t32.js [d] */
const {start}=require('./t.js');const d=process.argv[2];
(async()=>{
  const x=await start({skip:1,dark:d==='d',w:375,h:695});const {p,shot,typ,cands,pickC,note}=x;let bad=0;const ok=(t,v,i='')=>{if(!v)bad++;console.log(v?'ok':'坏',t,v?'':JSON.stringify(i))};
  await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
  await p.evaluate(()=>{showTab('type');KB.show($('#note'));KB.setLang('en')});await p.waitForTimeout(200);
  const strip=()=>p.$eval('#kb .strip',s=>s.innerText.replace(/\s+/g,' '));const sp=()=>p.locator('#kb [data-k="sp"]').tap();
  await typ('happ');let c=await cands();ok('联想 happ',c[0]==='happ'&&c[1]==='happy',c);ok('没打完不标红',await p.locator('.cand .bad').count()===0);await shot('en1'+(d||''));
  await pickC('happy');await p.waitForTimeout(150);ok('选词加空格',await note()==='happy ',await note());let s=await strip();ok('释义条有英语词',/快乐|幸福/.test(s),s);c=await cands();ok('接下来的词',c.length>2,c);await shot('en2'+(d||''));
  await p.locator('#kb .nx .x').tap();await p.waitForTimeout(80);ok('按×回工具栏',await p.locator('#kb .tool').count()===1);
  await typ('recieve');c=await cands();ok('第一个是原样，第二个是改对的',c[0]==='recieve'&&c[1]==='receive',c);ok('标红',await p.locator('.cand .bad .er').count()>0);await p.waitForTimeout(200);s=await strip();ok('释义条说是不是想打',/是不是想打/.test(s)&&/收到/.test(s),s);await shot('en3'+(d||''));
  await sp();await p.waitForTimeout(250);ok('空格打出原样',(await note())==='happy recieve ',await note());s=await strip();ok('打出去以后给改法',/好像拼错了/.test(s)&&/receive/.test(s),s);await shot('en4'+(d||''));
  await p.locator('#kb [data-p="fx"][data-v="0"]').tap();await p.waitForTimeout(250);ok('点一下改掉',(await note())==='happy receive ',await note());s=await strip();ok('记下不会拼',/记下了，不会拼/.test(s),s);ok('进了不会',await p.evaluate(()=>Know.state('e:receive'))==='cn');
  await p.locator('#kb [data-k="t:."]').tap().catch(()=>{});await p.waitForTimeout(80);console.log('标点键后',JSON.stringify(await note()));
  await typ('beutiful');await pickC('beautiful');await p.waitForTimeout(200);ok('选改正算不会拼',await p.evaluate(()=>Know.state('e:beautiful'))==='cn');
  for(let i=0;i<1;i++){await typ('rocio');await sp();await p.waitForTimeout(200)}s=await strip();ok('自己的名字也会问',/没拼错/.test(s),s);await p.locator('#kb [data-p="fx"][data-v="-1"]').tap();await p.waitForTimeout(120);await typ('rocio');ok('记住以后不标红',await p.locator('.cand .bad').count()===0);await sp();await p.waitForTimeout(150);
  await typ('im');c=await cands();ok("im → I'm",c[1]==="I'm",c);await sp();await typ('went');s=(await p.waitForTimeout(150),await strip());ok('变化形找到原形',/go 的过去式/.test(s),s);await sp();await p.waitForTimeout(150);
  await typ('apple');await p.waitForTimeout(150);const n=await p.locator('#kb .ws button').count();ok('后面跟着日语',n>1,await strip());await p.locator('#kb .ws button').nth(1).tap();await p.waitForTimeout(80);await shot('en5'+(d||''));ok('日语词可以输入',await p.locator('#kb [data-p="inja"]').count()===1);await p.locator('#kb [data-p="inja"]').tap();await p.waitForTimeout(150);console.log('输入日语后',JSON.stringify(await note()));
  // 中文键盘
  await p.evaluate(()=>{KB.setLang('zh');const n=$('#note');n.value='';n.dispatchEvent(new Event('input'))});await typ('xihuan');await p.waitForTimeout(350);s=await strip();ok('中文后面有日语和英语',/like|love/i.test(s)&&/好/.test(s),s);await shot('en6'+(d||''));
  await p.evaluate(()=>{KB.clearRaw();KB.setLang('ja')});await typ('kawaii');await p.waitForTimeout(200);c=await cands();ok('日语不受影响',/かわいい|可愛い/.test(c[0]),c);
  console.log('错误',x.errs.length,x.errs.slice(0,4));console.log(bad?'有 '+bad+' 个坏的':'全部 ok');await x.b.close();process.exit(bad||x.errs.length?1:0);
})().catch(e=>{console.log(e);process.exit(1)});
