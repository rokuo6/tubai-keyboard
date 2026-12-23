const {start}=require('./t.js');(async()=>{const x=await start({skip:1,hash:'#type',bypass:1});const {p}=x;await p.waitForSelector('#boot',{state:'detached'});
 /* 装成安装包以后：自己取汇率和流行语。用假地址试 */
 await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({json:{date:'2027-01-05',jpy:Object.fromEntries(['jpy','cny','hkd','twd','usd','eur','krw','gbp','sgd','aud','cad','thb','myr'].map(k=>[k,k==='jpy'?1:.05]))},headers:{'access-control-allow-origin':'*'}}));
 await p.route('https://feed.test/**',r=>r.fulfill({json:{d:'2027-01-05',l:[{w:'新词テスト',r:'しんごてすと',zh:'测试用',ex:'a',exzh:'b',tag:'t',src:'s',url:'https://example.com'},{w:'坏的',url:'javascript:alert(1)'}]},headers:{'access-control-allow-origin':'*'}}));
 await p.evaluate(()=>{window.TubaiNative={feed:'https://feed.test/'};0});await p.reload();await p.evaluate(()=>{window.TubaiNative={feed:'https://feed.test/'}});await p.waitForSelector('#boot',{state:'detached'});
 await p.route('**/data/rates.json',async r=>{const j=await (await r.fetch()).json();j.d='2026-12-01';r.fulfill({json:j})});
 await p.evaluate(()=>{SLANG=null;return slang()});await p.waitForTimeout(300);console.log('流行语自动换新：',await p.evaluate(async()=>[(await slang()).map(w=>w.w).slice(0,3).join(),SLD]));
 await p.evaluate(()=>{localStorage.removeItem('tubai.calc');showTab('type');KB.show(document.querySelector('#note'));KB.openPanel('calc')});await p.waitForTimeout(500);console.log('汇率自动换新：',await p.locator('#cqx').innerText());
 /* 坏文件、断网：还用原来的 */
 await p.unroute('https://feed.test/**');await p.route('https://feed.test/**',r=>r.fulfill({body:'<html>',headers:{'access-control-allow-origin':'*'}}));await p.evaluate(()=>{localStorage.removeItem('tubai.feedat.slang.json');SLANG=null;return slang()});await p.waitForTimeout(200);console.log('取到坏文件：',await p.evaluate(async()=>[(await slang()).length,SLD]));
 await p.evaluate(()=>{localStorage.removeItem('tubai.feedat.slang.json');setCfg('feed',false);SLANG=null});let hit=0;p.on('request',r=>{if(/feed.test/.test(r.url()))hit++});await p.evaluate(()=>slang());await p.waitForTimeout(200);console.log('关掉开关后请求次数',hit);
 await p.evaluate(()=>showTab('me'));console.log('设置里有开关',await p.locator('#p-me [data-v=feed]').count());
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
