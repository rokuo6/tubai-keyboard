const {start}=require('./t.js');const fs=require('fs');const D=process.argv[2]==='d'?'d':'',W=+process.argv[3]||390,Hh=+process.argv[4]||780;(async()=>{
 const J=n=>JSON.parse(fs.readFileSync(__dirname+'/hw/'+n+'.json'));const ja=J('tja'),zh=J('tzh'),kvg=J('kvg'),let_=J('letters_test');
 const x=await start({skip:1,hash:'#type',dark:!!D,w:W,h:Hh});const {p,shot,note}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 const c=await p.context().newCDPSession(p);const touch=(t,a)=>c.send('Input.dispatchTouchEvent',{type:t,touchPoints:a.map(q=>({x:q[0],y:q[1]}))});
 const clear=()=>p.evaluate(()=>{const n=document.querySelector('#note');n.value='';n.dispatchEvent(new InputEvent('input'))});
 let seed=5;const rnd=()=>(seed=(seed*1103515245+12345)&0x7fffffff)/0x7fffffff;
 /* 点插密，每个点抖 0.7px，像真手指 */
 const draw=async(st,bx,by,k)=>{for(const s of st){const P=[];s.forEach(([a,b],i)=>{const q=[bx+a*k,by+b*k];if(i){const o=P[P.length-1],n=Math.max(1,Math.round(Math.hypot(q[0]-o[0],q[1]-o[1])/7));for(let j=1;j<n;j++)P.push([o[0]+(q[0]-o[0])*j/n,o[1]+(q[1]-o[1])*j/n])}P.push(q)});const z=([a,b])=>[a+(rnd()-.5)*1.4,b+(rnd()-.5)*1.4];await touch('touchStart',[z(P[0])]);for(const q of P.slice(1))await touch('touchMove',[z(q)]);await touch('touchEnd',[])}};
 const box=()=>p.locator('.hw').boundingBox();
 const lay=(l,v)=>p.evaluate(([l,v])=>{KB.setLang(l);if(v==='hw')KB.setHand();else KB.setLay(v)},[l,v]);
 const strip=()=>p.evaluate(()=>{const w=document.querySelector('.strip .ws .on')||document.querySelector('.strip .ws button');if(!w)return'';const c=w.cloneNode(true);const r=[...c.querySelectorAll('rt')].map(e=>e.textContent).join('');c.querySelectorAll('rt').forEach(e=>e.remove());return c.textContent+'('+r+') '+document.querySelector('.strip .zh').textContent});
 /* 日语：图书馆三个字，一个接一个写，中间停一下 */
 await lay('ja','hw');await p.waitForTimeout(1200);await shot('h0'+D);let b=await box();console.log('手写区',Math.round(b.width)+'×'+Math.round(b.height),'键盘总高',await p.$eval('#kb',e=>e.offsetHeight));
 const k=(b.height-40)/255;
 for(const ch of '図書館'){const t=Date.now();await draw(ja[ch],b.x+80,b.y+20,k);await p.waitForTimeout(120);console.log(ch,'候选',(await x.cands()).slice(0,6).join(' '),'| 释义条',await strip());if(ch==='図')await shot('h1'+D);await p.waitForTimeout(700)}
 await p.locator('#kb [data-k=sp]').tap();await p.waitForTimeout(200);console.log('写完按空格：',await note(),'| 释义条',await strip());await shot('h2'+D);
 console.log('会不会读没有被动过：',await p.evaluate(()=>Store.all('rd').length));
 await clear();const kana=ch=>ja[ch]||kvg[ch];
 for(const[ch,s]of[['が',1],['っ',.45],['こ',1],['う',1]]){await draw(kana(ch),b.x+90,b.y+20+(1-s)*k*200,k*s);await p.waitForTimeout(820)}await p.locator('#kb [data-k=sp]').tap();await p.waitForTimeout(80);console.log('假名：',await note());
 await clear();for(const ch of ['门','们'].slice(0,1)){await draw(zh['门'],b.x+80,b.y+20,k);await p.waitForTimeout(150)}console.log('写简体「门」：',(await x.cands()).slice(0,4).join(' '),await strip());
 await p.locator('#kb [data-k=un]').tap();await p.waitForTimeout(150);console.log('撤一笔后笔画数候选：',(await x.cands()).slice(0,3).join(' '));await p.locator('#kb [data-k=del]').tap();await p.waitForTimeout(80);console.log('删除清掉笔迹，输入框没动：',JSON.stringify(await note()),await p.evaluate(()=>KB.raw()));
 /* 一次写两个字 */
 const k2=(b.width-40)/2/300;await draw(ja['学'],b.x+14,b.y+30,k2);await draw(ja['校'],b.x+14+k2*290,b.y+30,k2);await p.waitForTimeout(200);console.log('并排写两个字：',(await x.cands()).slice(0,4).join(' '));await shot('h3'+D);await p.locator('.cand [data-c="0"]').tap();
 /* 快手：写完马上按句号 */
 await draw(ja['水'],b.x+80,b.y+20,k);await p.locator('#kb [data-k="t:。"]').tap();await p.waitForTimeout(400);console.log('写完马上按句号：',await note());
 /* 小句号 */
 await draw(kvg['。'],b.x+20,b.y+b.height-40,.1);await p.waitForTimeout(150);console.log('写个小圈：',(await x.cands()).slice(0,4).join(' '));await p.locator('#kb [data-k=del]').tap();
 /* 中文 */
 await clear();await lay('zh','hw');await p.waitForTimeout(300);b=await box();for(const ch of '谢谢你'){await draw(zh[ch],b.x+80,b.y+20,k);await p.waitForTimeout(850)}console.log('中文：',(await x.cands()).slice(0,5).join(' '));await p.locator('#kb [data-k="en"]').tap();await p.waitForTimeout(80);console.log('→',JSON.stringify(await note()));
 /* 英文：连着写一个词 */
 await clear();await lay('en','hw');await p.waitForTimeout(900);b=await box();const Hh_={h:[0,1],e:[.45,.55],l:[0,1],o:[.45,.55],t:[0,1],k:[0,1],y:[.45,.8],n:[.45,.55],i:[.2,.8],g:[.45,.8]};
 const word=async w=>{let X=b.x+14;const u=Math.min(70,(b.width-30)/w.length/.75);for(const ch of w){const st=let_[ch][0],[t,h]=Hh_[ch];let a=1e9,z=-1e9,q=1e9,v=-1e9;for(const s of st)for(const[m,n]of s){a=Math.min(a,m);z=Math.max(z,m);q=Math.min(q,n);v=Math.max(v,n)}const kk=h*u/Math.max(v-q,(z-a)*.6);await draw(st.map(s=>s.map(([m,n])=>[m-a,n-q])),X,b.y+30+t*u,kk);X+=(z-a)*kk+u*.13}};
 for(const w of['hello','the','thing']){await word(w);await p.waitForTimeout(250);console.log('英文',w,'→',(await x.cands()).slice(0,5).join(' '));if(w==='hello')await shot('h4'+D);const i=(await x.cands()).indexOf(w);if(i>=0)await p.locator(`.cand [data-c="${i}"]`).tap();else await p.locator('#kb [data-k=del]').tap();await p.waitForTimeout(60)}console.log('→',JSON.stringify(await note()));
 /* 五笔 */
 await clear();await lay('zh','wb');await p.waitForTimeout(500);await x.typ('w');console.log('五笔 w',(await x.cands()).join(' '));await x.typ('q');await shot('h5'+D);await p.locator('#kb [data-k=sp]').tap();await x.typ('vb');console.log('vb',(await x.cands()).slice(0,4).join(' '));await p.locator('#kb [data-k=sp]').tap();
 await x.typ('khlg');console.log('khlg 四码不唯一，等着选：',await note(),(await x.cands()).slice(0,4).join(' '));await x.typ('wgkg');await p.waitForTimeout(150);console.log('第五码顶字、四码唯一自动上：',await note());await x.typ('wz');console.log('z 键',(await x.cands()).slice(0,6).join(' '));await p.locator('#kb [data-k=del]').tap();await p.locator('#kb [data-k=del]').tap();
 console.log('五笔没有污染拼音记忆：',await p.evaluate(()=>JSON.stringify([Store.all('raw').length,Store.all('uw').length])));
 /* 笔画 */
 await clear();await lay('zh','sk');await p.waitForTimeout(300);await shot('h6'+D);await x.typ('nnpnz');console.log('笔画',await p.locator('.pre').textContent(),(await x.cands()).slice(0,8).join(' '));await shot('h7'+D);await p.locator('.cand [data-c="0"]').tap();
 /* 双拼 */
 await clear();await lay('zh','sp');await p.waitForTimeout(200);await x.typ('nihcvsgo');console.log('双拼',await p.locator('.pre').textContent(),(await x.cands()).slice(0,5).join(' '));await shot('h8'+D);await p.locator('.cand [data-c="0"]').tap();console.log('→',await note(),await p.evaluate(()=>JSON.stringify(Store.all('raw').concat(Store.all('uw')).map(x=>x[0]))));
 /* 长按语言键 */
 const L=await p.locator('#kb [data-k=lang]').boundingBox();await touch('touchStart',[[L.x+20,L.y+20]]);await p.waitForTimeout(500);await touch('touchEnd',[]);await p.waitForTimeout(100);await shot('h9'+D);await p.locator('.lsel [data-l="en"]').tap();await p.waitForTimeout(100);console.log('长按换成英文：',await p.evaluate(()=>KB.lang()+KB.layout()));
 await p.locator('#kb .tool [data-v=more]').tap();await p.waitForTimeout(150);await shot('h10'+D);await p.locator('#kb .mg [data-v=edit]').tap();await p.waitForTimeout(300);await shot('h11'+D);
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
