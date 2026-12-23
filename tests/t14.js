/* 自己的 API 表单：装成安装包时的样子（模拟），DeepSeek 列模型、选、试 */
const {start}=require('./t.js');(async()=>{
 const x=await start({skip:1});const {p,shot}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>{showTab('me');ACT.ai()});await p.waitForTimeout(250);await shot('d0');
 console.log('网页版密钥框是灰的',await p.locator('#apik').isDisabled());await p.evaluate(()=>closeTop(true));
 await p.evaluate(()=>{window.__saved=null;window.TubaiNative={saveApi:j=>{window.__saved=j}};const F=window.fetch;window.__f=[];window.fetch=(u,o={})=>{u=String(u);if(!u.startsWith('http'))return F(u,o);window.__f.push([o.method||'GET',u,o.body?JSON.parse(o.body).model:'']);
  if(o.headers.authorization!=='Bearer good')return Promise.resolve(new Response('{}',{status:401}));
  if(u.endsWith('/models'))return Promise.resolve(new Response(JSON.stringify({data:[{id:'deepseek-flash'},{id:'deepseek-v4-pro'}]})));
  return Promise.resolve(new Response('data: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: {"choices":[{"delta":{"content":"了"}}]}\n\ndata: [DONE]\n'))};ACT.ai()});
 await p.waitForTimeout(200);const msg=()=>p.locator('#apin').textContent();
 await p.locator('#apit').tap();console.log('没填密钥 →',await msg());
 await p.locator('#apik').fill('bad');await p.locator('#apit').tap();await p.waitForTimeout(150);console.log('错的密钥 →',await msg());
 await p.locator('#apik').fill('good');await p.locator('#apim').fill('');await p.locator('#apit').tap();await p.waitForTimeout(150);console.log('模型空着 →',await msg(),await p.$$eval('[data-pm]',l=>l.map(b=>b.dataset.pm)));await shot('d1');
 await p.locator('[data-pm]').first().tap();await p.waitForTimeout(250);console.log('选了 →',await msg());
 console.log(await p.evaluate(()=>[window.__saved,JSON.stringify(window.__f),JSON.stringify(localStorage).includes('good'),Store.dump().includes('good')]));
 for(const t of ['claude','gemini','openai','deepseek']){await p.locator(`[data-t=${t}]`).tap();console.log(t,await p.locator('#apiu').inputValue(),await p.locator('#apim').inputValue())}
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
