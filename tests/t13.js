/* API 教程、备份、夸奖不带回主页、没有任何上传 */
const {start}=require('./t.js');(async()=>{
 const x=await start({skip:1,mock:1});const {p,shot}=x;const reqs=[];p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8123/')&&!/^(blob|data):/.test(r.url())||r.method()!=='GET')reqs.push(r.method()+' '+r.url())});
 await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 await p.evaluate(()=>{showTab('me');ACT.ai()});await p.waitForTimeout(300);await shot('c0');
 await p.locator('.over [data-a=apiTour]').tap();await p.waitForTimeout(300);const seen=new Set();let n=0;
 while(n++<120&&await p.locator('#at').count()){const s=await p.evaluate(()=>[document.querySelector('#at .dlg p').textContent,document.querySelector('.af .hint')?.dataset.r||'',document.querySelector('#at .dlg').classList.contains('typing')]);
  if(!s[2]&&!seen.has(s[0])){seen.add(s[0]);console.log(s[1].padEnd(6),s[0]);if(/粘在这一格|真的会没|回话了/.test(s[0]))await shot('c'+seen.size)}
  await p.locator('#at .dlg').tap();await p.waitForTimeout(25)}
 await p.evaluate(()=>{while(stack.length)closeTop(true);ACT.backup()});await p.waitForTimeout(250);await shot('cb');await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>{showTab('learn');praise('测试')});console.log('主页上的夸奖框',await p.locator('.praise').count());
 await p.evaluate(()=>{Fav.toggle({key:'星|ほし',w:'星',r:'ほし',zh:'星星',ruby:[['星','ほし']],id:1532})});await p.waitForTimeout(5000);
 console.log('云端写入',await p.evaluate(()=>Object.keys(window.__docs).length),'外部请求',reqs);
 console.log(await p.evaluate(()=>{const d=Store.dump();Store.clear('fav');const a=Store.all('fav').length;const o=JSON.parse(d);for(const k in o.fav)o.fav[k].t=Date.now()+1;Store.load(JSON.stringify(o));return[a,Store.all('fav').length]}));
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
