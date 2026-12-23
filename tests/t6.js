/* 把兔白教程从头走到尾：只按亮的地方；再测「只按下一步」「上一步」「收起键盘后自己摆好」 */
const {start}=require('./t.js');const D=process.argv[2]||'',H=+process.argv[3]||0;(async()=>{
 const x=await start({skip:1,hash:'#type',dark:D==='d',h:H||730,w:H?360:390});const {p,shot}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 await p.evaluate(()=>{localStorage.setItem('tubai.draft','原来的字');document.querySelector('#note').value='原来的字'});
 await p.evaluate(()=>Tour.start(0));await p.waitForTimeout(200);
 const st=()=>p.evaluate(()=>{const c=document.querySelector('#coach');if(c.hidden)return null;const s=Coach.step(),r=c.querySelector('.ring'),q=r.getBoundingClientRect(),y=c.querySelector('.say').getBoundingClientRect();return{t:c.querySelector('.sn span').textContent,s:s.s,must:!!(s.do||s.type||s.pick),ring:!r.hidden,x:q.left+q.width/2,y:q.top+q.height/2,q:[q.left,q.top,q.right,q.bottom],say:[y.top,y.bottom],lang:KB.lang(),panel:KB.panel()}});
 const log=[];let last='',same=0,n=0;const t0=Date.now();const c=await p.context().newCDPSession(p);const touch=(t,a)=>c.send('Input.dispatchTouchEvent',{type:t,touchPoints:a});
 if(D!=='n')while(Date.now()-t0<56000){
  const s=await st();if(!s)break;const k=s.t+s.s;
  if(k!==last){last=k;same=0;await p.waitForTimeout(180);const s2=await st();if(!s2||s2.s!==s.s)continue;Object.assign(s,s2);log.push(`${s.t} ${s.s} ${s.ring?'':'[无框]'}${s.ring&&s.say[1]>s.q[1]+4&&s.say[0]<s.q[3]-4?' !!对话框挡住':''}`);await shot('7'+D+(H||'')+String(++n).padStart(2,'0'))}
  else if(++same>25){console.log('STUCK',s);break}
  if(!s.must){await p.mouse.click(5,s.say[1]+30>700?200:s.say[1]+30);await p.waitForTimeout(40);continue}
  if(!s.ring){await p.waitForTimeout(120);continue}
  if(/按住「星」/.test(s.s)){await touch('touchStart',[{x:s.x,y:s.y}]);await p.waitForTimeout(600);await touch('touchEnd',[]);await p.waitForTimeout(150);await shot('7'+D+'menu');const z=await st();await p.touchscreen.tap(z.x,z.y);await p.waitForTimeout(450);continue}
  if(/滑到哪/.test(s.s)){const b=await p.$$eval('.chips [data-w]',l=>l.slice(0,4).map(e=>{const r=e.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]}));await touch('touchStart',[{x:b[0][0],y:b[0][1]}]);await p.waitForTimeout(260);for(const q of b.slice(1)){await touch('touchMove',[{x:q[0],y:q[1]}]);await p.waitForTimeout(40)}await shot('7'+D+'slide');await touch('touchEnd',[]);await p.waitForTimeout(900);continue}
  if(/随便点一个/.test(s.s)){await p.locator('.km button').nth(3).tap();await p.waitForTimeout(450);continue}
  await p.touchscreen.tap(s.x,s.y);await p.waitForTimeout(140);
 }
 console.log(log.join('\n'));console.log(await p.evaluate(()=>[tab,document.querySelector('#coach').hidden,document.querySelector('#note').value,localStorage.getItem('tubai.draft'),KB.lang(),Object.keys(CFGX).length]),(Date.now()-t0)/1000);
 if(D==='n'){
  let bad=0,k=0;for(;;){const s=await st();if(!s)break;await p.waitForTimeout(230);const z=await st();if(z.must&&!z.ring){bad++;console.log('没有框',z)}k++;await p.locator('[data-co=n]').tap();await p.waitForTimeout(60)}console.log('只按下一步',k,'步，缺框',bad);
  await p.evaluate(()=>Tour.start(11));await p.waitForTimeout(250);for(let i=0;i<30;i++){await p.locator('[data-co=p]').tap();await p.waitForTimeout(200);const z=await st();if(z.must&&!z.ring){bad++;console.log('往回没有框',z)}}console.log('往回 30 步，缺框合计',bad);
  await p.evaluate(()=>Tour.start(1));await p.waitForTimeout(250);await p.evaluate(()=>KB.hide());await p.waitForTimeout(1500);console.log('收起键盘后',await st());
  await p.locator('[data-co=x]').tap();console.log('退出',await p.evaluate(()=>[document.querySelector('#coach').hidden,document.querySelector('#note').value]));
 }
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
