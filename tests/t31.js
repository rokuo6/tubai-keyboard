/* 常用语分段选词。node t31.js [d] */
const {start}=require('./t.js');const d=process.argv[2];
(async()=>{
  const x=await start({skip:1,dark:d==='d',w:375,h:695});const {p,shot}=x;let bad=0;const ok=(t,v,i='')=>{if(!v)bad++;console.log(v?'ok':'坏',t,i)};
  await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('mix'));
  await p.evaluate(()=>{Store.set('phr','p1',{l:'家',x:'〒169-0075 東京都新宿区高田馬場1-2-3 メゾン早稲田205号室',k:'dz',o:1});Store.set('phr','p2',{l:'',x:'いつもお世話になっております。王と申します。',k:'',o:2});showTab('type');KB.show($('#note'))});
  await p.waitForTimeout(200);await p.locator('#kb .tool [data-v="phr"]').tap();await p.waitForTimeout(200);await shot('ph1'+(d||''));
  const chips=()=>p.$$eval('.chips [data-w]',l=>l.map(b=>{const c=b.cloneNode(true);c.querySelectorAll('rt').forEach(x=>x.remove());return c.textContent}).join('|'));
  const T={
    '〒169-0075 東京都新宿区高田馬場1-2-3 メゾン早稲田205号室':'〒|169-0075|東京都|新宿区|高田馬場|1-2-3|メゾン早稲田|205号室',
    '東京都豊島区南大塚三丁目12番5号 コーポ山田101':'東京都|豊島区|南大塚|三丁目12番5号|コーポ山田|101',
    '1690075東京都新宿区三田4-5-6':'1690075|東京都|新宿区|三田|4-5-6',
    '大阪府大阪市北区梅田2-4-9':'大阪府|大阪市北区|梅田|2-4-9',
    '京都府京都市左京区吉田本町':'京都府|京都市左京区|吉田本町',
    '北海道札幌市中央区北1条西2丁目':'北海道|札幌市中央区|北1条西2丁目',
    '神奈川県横浜市港北区日吉4丁目1番1号':'神奈川県|横浜市港北区|日吉|4丁目1番1号',
    '千葉県市川市市川1-1-1':'千葉県|市川市|市川|1-1-1',
    '東京都町田市原町田6-1-1':'東京都|町田市|原町田|6-1-1',
    '東京都港区六本木１−２−３　ハイツB棟 302':'東京都|港区|六本木|１−２−３|ハイツB棟|302',
    '広島県安芸郡府中町大通3-5-1':'広島県|安芸郡府中町|大通|3-5-1',
    '東京都千代田区一番町5-2':'東京都|千代田区|一番町|5-2',
    '上海市浦东新区世纪大道100号环球金融中心20楼':'上海市|浦东新区|世纪大道|100号|环球金融中心|20楼',
    '北京市朝阳区建国路88号3号楼1201室':'北京市|朝阳区|建国路|88号|3号楼|1201室',
    '广东省深圳市南山区粤海街道科技园路8号 A栋 1203':'广东省|深圳市|南山区|粤海街道|科技园路|8号|A栋|1203',
    '收件人 小林 13800138000':null,'我在上海市里走了3个小时':null,'千葉県に行きました':null,'電話 090-1234-5678':null,
  };
  for(const t in T){await p.evaluate(t=>KB.openWords(t),t);await p.waitForTimeout(60);const c=await chips();T[t]?ok(t,c===T[t],c===T[t]?'':c):console.log('  ',t,'→',c)}
  /* 点选词、长按、返回 */
  await p.evaluate(()=>KB.panel()==='words');await p.locator('[data-k="p:clip"]').tap();await p.waitForTimeout(150);
  await p.locator('#kb [data-k="p:"], #kb [data-k="abc"], #kb .kbar .k').first().tap();await p.waitForTimeout(150);
  await p.locator('#kb .tool [data-v="phr"]').tap();await p.waitForTimeout(150);
  await p.locator('[data-p=pickp]').first().tap();await p.waitForTimeout(250);await p.locator('.chips [data-w]').nth(5).tap();await shot('ph2'+(d||''));
  await p.locator('[data-k=wi]').tap();await p.waitForTimeout(150);ok('只打出番地',await x.note()==='1-2-3',await x.note());
  ok('还能再挑一段',await p.evaluate(()=>KB.panel())==='words',await p.evaluate(()=>KB.panel()));
  if(await p.evaluate(()=>KB.panel())==='words'){await p.locator('[data-k="p:phr"]').tap();await p.waitForTimeout(150)}
  ok('返回到常用语',await p.evaluate(()=>KB.panel())==='phr');
  const r=await p.locator('[data-ph]').nth(1).boundingBox(),cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+80,y:r.y+20}]});await p.waitForTimeout(560);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(250);
  ok('长按进选词，没有打出整句',await p.evaluate(()=>KB.panel())==='words'&&await x.note()==='1-2-3',await chips());
  await p.locator('[data-k="p:phr"]').tap();await p.waitForTimeout(150);await p.locator('[data-ph]').first().tap();await p.waitForTimeout(150);ok('点一条整段打出来',(await x.note()).endsWith('205号室'),await x.note());
  console.log(x.errs);if(bad||x.errs.length)process.exitCode=1;await x.b.close();
})().catch(e=>{console.error(e);process.exit(1)});
