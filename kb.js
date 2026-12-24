'use strict';
/* 键盘 */
const KB=(()=>{
  const el=$('#kb'),subs=new Set();
  const inAI=t=>!!t&&(t.id==='aiq'||t.id==='aix');
  const TOOLS={more:'更多',clip:'剪贴板',fav:'收藏',phr:'常用语',kao:'颜文字',dic:'词典',emoji:'表情',sym:'符号',rev:'复习',edit:'键盘编辑',kana:'五十音',slang:'流行语',calc:'计算器'};
  /* 键盘一共四个：中文、日语、英文、手写。中文和日语各用哪种键位，在「更多」里选 */
  const LAY={zh:[['26','拼音 26 键'],['9','拼音九键'],['sp','小鹤双拼'],['wb','五笔 86'],['sk','笔画']],ja:[['26','26 键'],['9','九宫格']],en:[['26','26 键']]},LK={ja:'lja',zh:'lzh',en:'len'};
  /* hw：正在用手写。手写不分语言，lang 还是上一次打字用的那种 */
  let hw=false,inkL='';const inkOn=()=>hw&&!quiz&&!sec(),hwKey=()=>inAI(T)?'hwAI':'hw',lay=L=>{const m=cfg(LK[L]);return LAY[L].some(x=>x[0]===m)?m:'26'};
  const mode=()=>inkOn()?'hw':lay(lang),INK='✍',LG=()=>inkOn()?inkL||lang:lang;
  let T=null,lang=cfg('lang'),raw='',shift=0,panel='',res=null,no=0,strip={w:[],i:0,m:''},dirty=false,quiz=false,parts=null,last='',lastSeg=null,etab=0,recent=[],nxt=[];
  try{recent=JSON.parse(localStorage.getItem('tubai.emo')||'[]')}catch(e){}
  const emit=(t,v)=>{for(const f of [...subs])f(t,v)};
  /* 安装包：NV 是安卓那边，ime 是「在别的 App 里弹出来的键盘」。这时候要翻页、看单词，就打开软件 */
  const NV=window.TubaiNative,ime=!!(NV&&NV.ime),away=r=>{if(!ime)return false;if(raw)flush();NV.open(r);return true};
  const sec=()=>!!(T&&T.secure),priv=()=>!!(T&&T.priv);
  const entH=()=>T&&T.go?`<span class="gl${T.go.length>2?' gs':''}">${E(T.go)}</span>`:ic('enter');

  /* ---------- 键位 ---------- */
  const L2={q:'1',w:'2',e:'3',r:'4',t:'5',y:'6',u:'7',i:'8',o:'9',p:'0',a:'@',s:'#',d:'¥',f:'%',g:'&',h:'*',j:'(',k:')',l:'/',z:'「',x:'」',c:'：',v:'；',b:'！',n:'？',m:'…'};
  const L2E={...L2,z:'"',x:"'",c:':',v:';',b:'!',n:'?',m:'-',d:'$'};
  const ck=(c,o={})=>`<button class="k ${o.c||''}" data-k="c:${c}" ${o.s?`data-s="${E(o.s)}"`:''} style="${o.f?`flex:${o.f}`:''}" aria-label="${E(o.n||c)}">${o.s?`<small>${E(o.s)}</small>`:''}${E(o.t||c)}${o.u?`<em>${o.u}</em>`:''}</button>`;
  const fk=(k,t,o={})=>`<button class="k f ${o.c||''}" data-k="${k}" style="flex:${o.f||1}" aria-label="${o.n||t}">${o.h||t}</button>`;
  const FL={あ:'あいうえお',か:'かきくけこ',さ:'さしすせそ',た:'たちつてと',な:'なにぬねの',は:'はひふへほ',ま:'まみむめも',や:'や（ゆ）よ',ら:'らりるれろ',わ:'わをんー〜','、':'、。？！…'};
  const flk=c=>`<button class="k j fl" data-k="f:${c}" aria-label="${c}行">${c==='、'?'<span>、。?!</span>':c}</button>`;
  const T9=[['','1','分词'],['abc','2'],['def','3'],['ghi','4'],['jkl','5'],['mno','6'],['pqrs','7'],['tuv','8'],['wxyz','9']];
  const LN={zh:'中文',ja:'日语',en:'English'};
  const bottom=()=>{const p=lang==='ja'?['、','。']:lang==='zh'?['，','。']:[',','.'],q=lang==='en'?['?','!']:['？','！'];
    const pk=i=>`<button class="k f" data-k="t:${p[i]}" data-s="${q[i]}" style="font-size:20px" aria-label="${p[i]}"><small>${q[i]}</small>${p[i]}</button>`;
    return`<div class="kr">${fk('p:num','123',{f:1.3,n:'数字和符号'})}${fk('p:emoji','表情',{h:ic('face')})}${pk(0)}<button class="k sp" data-k="sp" style="flex:3.4" aria-label="空格">${inkOn()?'手写':LN[lang]+({wb:' 五笔',sk:' 笔画',sp:' 双拼'}[mode()]||'')}</button>${pk(1)}<button class="k f lg" data-k="lang" style="flex:1.35" aria-label="${inkOn()?'现在是手写，点一下回到'+LN[lang]:'切换中日英，现在是'+LN[lang]}，按住可以选">${[['zh','中'],['ja','日'],['en','英']].map(([l,n])=>`<span class="${l===lang&&!inkOn()?'on':''}">${n}</span>`).join('')}</button>${fk('en','回车',{f:1.4,c:'en',h:entH()})}</div>`};
  /* 五笔的键名字、双拼的韵母，写在键的下面 */
  const WB={q:'金',w:'人',e:'月',r:'白',t:'禾',y:'言',u:'立',i:'水',o:'火',p:'之',a:'工',s:'木',d:'大',f:'土',g:'王',h:'目',j:'日',k:'口',l:'田',x:'纟',c:'又',v:'女',b:'子',n:'已',m:'山',z:'?'};
  const XH={q:'iu',w:'ei',r:'uan',t:'ue',y:'un',u:'sh',i:'ch',o:'uo',p:'ie',s:'ong',d:'ai',f:'en',g:'eng',h:'ang',j:'an',k:'ing',l:'iang',z:'ou',x:'ia',c:'ao',v:'zh ui',b:'in',n:'iao',m:'ian'};
  const BH={h:'一',s:'丨',p:'丿',n:'丶',z:'乛','*':'＊'};
  const qrow=(s,o={})=>[...s].map(c=>ck(c,{s:(lang==='en'?L2E:L2)[c],t:shift?c.toUpperCase():c,...o,u:lang!=='zh'?'':mode()==='wb'?WB[c]:mode()==='sp'?XH[c]:''})).join('');
  function keysH(){
    if(panel==='num')return`<div class="kr">${[...'1234567890'].map(c=>`<button class="k" data-k="t:${c}">${c}</button>`).join('')}</div><div class="kr">${[...(lang==='en'?'@#$%&*()+=':'＠＃￥％＆＊（）＋＝')].map(c=>`<button class="k" data-k="t:${c}">${c}</button>`).join('')}</div><div class="kr">${fk('p:sym','更多',{f:1.4})}${[...(lang==='en'?'-_/:;"\'':'－＿／：；「」')].map(c=>`<button class="k" data-k="t:${E(c)}">${E(c)}</button>`).join('')}${fk('del','删除',{f:1.4,h:ic('del')})}</div><div class="kr">${fk('p:','返回',{f:1.5})}${['！','？','…','〜','・'].map(c=>`<button class="k f" data-k="t:${c}" style="font-size:19px">${c}</button>`).join('')}${fk('sp','空格',{f:2,h:ic('sp')})}${fk('en','回车',{f:1.4,c:'en',h:entH()})}</div>`;
    if(mode()==='hw')return`<div class="kr hwr"><div class="hw" role="img" aria-label="手写区"><canvas></canvas><p>中文、日语、英文都能写。停一下再写，前一个就打出去了</p></div><div class="hwk">${fk('del','删除',{h:ic('del')})}${fk('un','撤一笔')}${fk('p:sym','标点')}</div></div>`+bottom();
    if(lang==='zh'&&mode()==='sk'){const t=(c,n)=>`<button class="k bh" data-k="c:${c}" aria-label="${n}">${BH[c]}<em>${n}</em></button>`;
      return`<div class="kr">${fk('t:，','，',{f:.7})}${t('h','横')}${t('s','竖')}${t('p','撇')}${fk('del','删除',{f:.9,h:ic('del')})}</div><div class="kr">${fk('t:。','。',{f:.7})}${t('n','点捺')}${t('z','折')}${t('*','不确定')}${fk('clr','重输',{f:.9})}</div><div class="kr">${fk('t:？','？',{f:.7})}${fk('t:！','！')}${fk('t:、','、')}${fk('t:…','…')}${fk('p:sym','符号',{f:.9})}</div>`+bottom()}
    if(lang==='ja'&&mode()==='9'){
      const r=(a,b,c)=>`<div class="kr">${a}${b.map(flk).join('')}${c}</div>`;
      return r(fk('t:？','？',{f:.8}),['あ','か','さ'],fk('del','删除',{f:.8,h:ic('del')}))+r(fk('t:！','！',{f:.8}),['た','な','は'],fk('mv:-1','左移',{f:.8,h:ic('left')}))+r(fk('t:…','…',{f:.8}),['ま','や','ら'],fk('mv:1','右移',{f:.8,h:ic('right')}))+`<div class="kr">${fk('p:sym','符号',{f:.8})}<button class="k j" data-k="sm" aria-label="小假名和浊音" style="font-size:17px">小 ゛゜</button>${flk('わ')}${flk('、')}${ck('ー',{c:'f',f:.8})}</div>`+bottom();
    }
    if(lang==='zh'&&mode()==='9'){
      const t=([s,d,n])=>n?fk('c:\'',n,{}):`<button class="k" data-k="c:${d}" data-s="${d}" aria-label="${s}" style="font-size:17px"><small>${d}</small>${s.toUpperCase()}</button>`;
      return`<div class="rdc" aria-label="读音" hidden></div><div class="kr">${fk('t:，','，',{f:.7})}${T9.slice(0,3).map(t).join('')}${fk('del','删除',{f:.9,h:ic('del')})}</div><div class="kr">${fk('t:。','。',{f:.7})}${T9.slice(3,6).map(t).join('')}${fk('clr','重输',{f:.9})}</div><div class="kr">${fk('t:？','？',{f:.7})}${T9.slice(6).map(t).join('')}${fk('p:sym','符号',{f:.9})}</div>`+bottom();
    }
    const sm=lang==='ja'&&cfg('small')?`<div class="kr s">${[...'っゃゅょん'].map(c=>`<button class="k j" data-k="c:${c}" style="font-size:18px" aria-label="小假名${c}">${c}</button>`).join('')}</div>`:'';
    const left=lang==='ja'?fk('sm','小',{f:1.45,n:'变成小假名'}):lang==='zh'?(mode()==='26'?fk("c:'",'分词',{f:1.45}):fk('p:sym','符号',{f:1.45})):fk('sh','大写',{f:1.45,h:ic('shift'),c:shift?'on1':''});
    return sm+`<div class="kr">${qrow('qwertyuiop')}</div><div class="kr">${lang==='ja'?qrow('asdfghjkl')+ck('ー',{s:'〜',c:'j',n:'长音'}):'<i style="flex:.5"></i>'+qrow('asdfghjkl')+'<i style="flex:.5"></i>'}</div><div class="kr">${left}${qrow('zxcvbnm')}${fk('del','删除',{f:1.45,h:ic('del')})}</div>`+bottom();
  }
  const SY=[['标点','、。，．・：；？！…‥〜ー「」『』（）【】〈〉《》“”‘’々〆〇※＊＆＠＃'],['数学','＋－×÷＝≠≒＜＞≦≧±％‰℃￥＄€£√∞∴∵①②③④⑤⑥⑦⑧⑨⑩'],['箭头','→←↑↓↗↘↙↖⇒⇔↔▲△▼▽■□●○◎◆◇★☆♪♡♥✓✕'],['假名','ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヴヵヶ゛゜ヽヾゝゞ']];
  const EG=['最近','笑脸','人和手','动物','食物','出行','活动','物品','符号','旗帜','颜文字'];
  let EMO=null,KAO=null,emoIdx=null;
  const loadEmo=async()=>{if(!EMO){EMO=await fetch('data/emoji.json').then(r=>r.json()).catch(()=>[]);emoIdx=new Map();EMO.flat().forEach(([e,z,,j])=>{for(const x of [z,j])if(x&&!emoIdx.has(x))emoIdx.set(x,e)});
      EMO.flat().forEach(([e,,t])=>{for(const x of (t||'').split(' '))if(x.length>1&&!emoIdx.has(x))emoIdx.set(x,e)});for(const [k,v] of Object.entries({猫:'🐱',犬:'🐶',狗:'🐶',花:'🌸',桜:'🌸',可愛い:'🥰',かわいい:'🥰',嬉しい:'😊',悲しい:'😢',好き:'❤️',大好き:'😍',ありがとう:'🙏',お疲れ様:'🍵',おめでとう:'🎉',雨:'☔',雪:'❄️',海:'🌊',寿司:'🍣',ラーメン:'🍜',コーヒー:'☕',お茶:'🍵',電車:'🚃',笑:'😂',笑う:'😄',怒る:'😠',眠い:'😴',暑い:'🥵',寒い:'🥶',星:'⭐',月:'🌙',太陽:'☀️',学校:'🏫',本:'📖',音楽:'🎵',勉強:'📚',誕生日:'🎂',ビール:'🍺'}))emoIdx.set(k,v)}
    if(!KAO)KAO=await fetch('data/kao.json').then(r=>r.json()).catch(()=>[])};

  /* ---------- 画 ---------- */
  function refresh(){if(!el.hidden)draw()}
  function draw(){
    el.style.setProperty('--kh',cfg('kh')+'px');
    $('.kin',el).innerHTML=`<div class="strip" ${cfg('strip')?'':'hidden'}></div><div class="top1"></div><div class="body1"></div>`;
    
    drawStrip();drawTop();drawBody();
  }
  const TALL=['more','emoji','phr','fav','sym','clip','calc','lay'];
  /* 换键盘：只换下面的键，上面的释义条不动，不会闪 */
  function swap(){el.style.setProperty('--kh',cfg('kh')+'px');if(!$('.body1',el))return draw();drawTop();drawBody()}
  function drawBody(){
    const b=$('.body1',el);if(!b)return;KP=null;el.classList.toggle('rdon',slipOn());const TH=slipOn()?74:62;const tall=TALL.includes(panel),wd=panel==='words',so=cfg('strip')&&!quiz&&!sec();$('.strip',el).style.display=so&&!tall?'':'none';$('.top1',el).style.display=tall||wd?'none':'';const bh=(cfg('kh')+8)*(lang==='ja'&&mode()==='9'?5:4)+(lang==='ja'&&mode()==='26'&&cfg('small')?42:0)+8;
    if(panel&&panel!=='num'){b.innerHTML=`<div style="height:${bh+(tall?TH+(so?58:0):wd?TH:0)}px;display:flex;flex-direction:column"></div>`;panelH(b.firstChild);return}
    b.innerHTML=`<div class="keys">${keysH()}</div>`;if(mode()==='hw')inkInit();
  }
  const kbar=(t='')=>`<div class="kr kbar">${fk('p:','返回',{f:1.6})}${t}${fk('sp','空格',{f:3,h:ic('sp')})}${fk('del','删除',{f:1.6,h:ic('del')})}${fk('en','回车',{f:1.6,c:'en',h:entH()})}</div>`;
  const MORE=[['键盘',[['lay','中文'],['lay','日语'],['edit','编辑']]],['打字',[['clip','剪贴板'],['phr','常用语'],['kao','颜文字'],['sym','符号'],['emoji','表情'],['calc','计算器 汇率']]],['日语',[['fav','收藏夹'],['rev','复习'],['cn','不会的词'],['dic','查词典'],['kana','五十音表'],['slang','流行语']]],['设置',[['tour','兔白教程'],['set','全部设置'],...(ime?[['picker','换输入法']]:[])]]];
  async function panelH(b){
    const pn=panel;
    if(pn==='cand'){b.innerHTML=`<div class="grid panel" style="flex:1" lang="ja"></div>${kbar()}`;$('.grid',b).innerHTML=candH(0);return}
    if(pn==='sym'){b.innerHTML=`<div class="tabs">${SY.map((s,i)=>`<button data-p="et" data-v="${i}" class="${i===etab?'on':''}">${s[0]}</button>`).join('')}</div><div class="sy panel" style="flex:1;align-content:start">${[...SY[Math.min(etab,3)][1]].map(c=>`<button data-p="ins" data-v="${E(c)}">${E(c)}</button>`).join('')}</div>${kbar()}`;return}
    if(pn==='emoji'){
      b.innerHTML='<p class="empty">载入表情…</p>';await loadEmo();if(panel!==pn||!b.isConnected)return;
      const g=etab===0?recent.map(x=>[x]):etab===10?null:EMO[etab-1]||[];
      b.innerHTML=`<div class="tabs">${EG.map((n,i)=>`<button data-p="et" data-v="${i}" class="${i===etab?'on':''}">${n}</button>`).join('')}</div>${g?`<div class="em panel" style="flex:1;align-content:start">${g.map(x=>`<button data-p="emo" data-v="${E(x[0])}" ${x[1]?`aria-label="${E(x[1])}"`:''}>${E(x[0])}</button>`).join('')||'<p class="empty" style="grid-column:1/-1">用过的表情会出现在这里</p>'}</div>`:`<div class="panel" style="flex:1">${KAO.map(([n,l])=>`<div class="sec" style="padding:8px 12px 4px">${n}</div><div class="km">${l.map(x=>`<button data-p="emo" data-v="${E(x)}">${E(x)}</button>`).join('')}</div>`).join('')}</div>`}${kbar()}`;
      const on=$('.tabs .on',b);if(on)on.scrollIntoView({inline:'center',block:'nearest'});return;
    }
    if(pn==='lay'){b.innerHTML=`<div class="panel" style="flex:1">${layH('lay')}<p class="pad sm">换语言和手写，按住右下角的「中日英」滑过去</p></div>${kbar()}`;return}
    if(pn==='calc'){b.innerHTML=Calc.html();Calc.open();return}
    if(pn==='clip'){clipH(b);return}
    if(pn==='words'){wordsH(b);return}
    if(pn==='phr'){const l=phrases();b.innerHTML=`<div class="panel" style="flex:1"><button class="row" data-p="newphr"><span class="g tag">新建常用语</span></button>${l.map(([k,p])=>`<div class="cl"><button class="g" data-p="ins" data-v="${E(p.x)}" data-ph="${E(k)}"><span>${p.l||p.k?`<small>${E([p.l,p.k].filter(Boolean).join('　'))}</small>`:''}${E(p.x.slice(0,160))}</span></button><button class="w" data-p="pickp" data-v="${E(k)}">选词</button></div>`).join('')||'<p class="pad sm">地址、邮箱、常说的话存在这里，点一下就整段打出来。</p>'}${l.length?'<p class="pad sm">点一条，整段打出来。只要其中一段，点「选词」，或者长按这一条。</p>':''}</div>${kbar()}`;return}
    if(pn==='fav'){const l=Store.all('fav').sort((a,b)=>b[2]-a[2]).slice(0,80);b.innerHTML=`<div class="panel" style="flex:1">${l.map(([,i])=>`<button class="row" data-p="ins" data-v="${E(i.w)}"><span class="g"><span lang="ja" class="wr">${rubyH(i.ruby)}</span>　<small>${E(i.zh)}</small></span></button>`).join('')||'<p class="empty">长按候选词就能收藏</p>'}</div>${kbar(l.length?fk('go:fav','练习',{f:1.6}):'')}`;return}
    if(pn==='more'){
      const w=await slangNow();if(panel!==pn||!b.isConnected)return;
      b.innerHTML=`<div class="panel" style="flex:1">${w?`<div style="display:flex;border-bottom:1px solid var(--line)"><button class="row" style="border:0;flex:1" data-p="slang1" data-v="${E(w.w)}"><span class="g"><small class="tag sl">流行语　${E(slYear(w))}</small>${slTag(w)}<span lang="ja" style="font-size:18px">${E(w.w)}</span><br><small>${E(w.zh.split('。')[0])}</small></span></button><button class="ic" style="width:64px;height:auto;border-left:1px solid var(--line)" data-p="go" data-v="slang" aria-label="搜索流行语">${ic('find')}</button></div>`:''}${MORE.map(([t,l])=>`<div class="mg"><b>${t}</b><div>${l.map(([k,n])=>`<button data-p="go" data-v="${k}">${k==='lay'?n+' '+layN(n==='中文'?'zh':'ja'):n}</button>`).join('')}</div></div>`).join('')}</div>${kbar()}`;return;
    }
  }
  const layN=l=>LAY[l].find(x=>x[0]===lay(l))[1].replace(/^拼音 ?/,'');
  /* 中文和日语各用哪种键位。「更多」和「键盘编辑」里都用它 */
  const layH=p=>[['zh','中文用'],['ja','日语用']].map(([l,n])=>`<div class="lay"><span>${n}</span>${LAY[l].map(([v,t])=>`<button data-${p==='lay'?'p':'a'}="lay" data-v="${l}:${v}" class="${lay(l)===v?'on':''}">${t}</button>`).join('')}</div>`).join('');
  /* 候选 */
  const candList=()=>res?res.x:raw?[]:nxt;
  const candH=from=>candList().slice(from,from?undefined:panel==='cand'?120:40).map((c,i)=>{const f=cfg('furi')&&!quiz&&c.ruby&&c.ruby.some(x=>x[1]);return`<button data-c="${i+from}"${c.L?` lang="${c.L}"`:''} class="${c.tag==='fix'?'fix':c.tag==='bad'?'bad':''}">${f?rubyH(c.ruby):c.tag==='bad'?`<span>${spellDiff(c.t,(res.x.find(x=>x.tag==='fix')||{}).t)}</span>`:E(c.x==='phr'?(c.t.length>10?c.t.slice(0,10)+'…':c.t):c.t)}${c.rest?`<small>${E(mode()==='sk'?[...c.rest.slice(0,4)].map(x=>BH[x]).join('')+(c.rest.length>4?'…':''):c.rest)}</small>`:''}</button>`}).join('');
  const rdL=()=>slipOn()&&res&&res.rd||[];
  /* 九键：左边那一列换成读音 */
  function drawRd(){const b=$('.rdc',el);if(!b)return;const l=raw&&!quiz&&res&&res.rd||[];b.hidden=!l.length;b.innerHTML=l.map((x,i)=>`<button data-p="rd" data-v="${i}" lang="en">${E(x[0])}</button>`).join('');b.scrollTop=0}
  function drawTop(){
    const t=$('.top1',el);if(!t)return;drawRd();const pre=!raw||raw===INK?'':lang==='zh'&&mode()==='sk'?[...raw].map(c=>BH[c]||c).join(''):res&&res.pre||raw;
    if(sec()&&!raw){t.innerHTML='<div class="tool"><span class="sm" style="flex:1;padding:12px 14px">密码框，打的字不会记下来</span><button class="x" data-p="hide" aria-label="收起键盘">'+ic('down')+'</button></div>';return}
    if(raw){t.innerHTML=`<div class="candw">${pre?`<div class="pre" lang="ja"><bdi>${E(pre)}</bdi></div>`:''}${rdL().length?`<div class="rds" aria-label="读音">${rdL().map((x,i)=>`<button data-p="rd" data-v="${i}" lang="${lang==='ja'?'ja':'en'}">${E(x[0].replace(/'/g,' '))}</button>`).join('')}</div>`:''}<div class="cand" lang="${lang}">${candH(0)}${res&&res.wait?`<span class="sm" style="padding:0 12px 8px;white-space:nowrap">词典还在载入${raw===INK?'，马上就认':''}…</span>`:''}</div><button class="x" data-p="cand" aria-label="展开候选">${ic(panel==='cand'?'up':'down')}</button></div>`;return}
    if(nxt.length&&!quiz){t.innerHTML=`<div class="candw nx"><div class="pre"><bdi>接下来</bdi></div><div class="cand" lang="en">${candH(0)}</div><button class="x" data-p="nx" aria-label="关掉，回到工具栏">${ic('x')}</button></div>`;return}
    t.innerHTML=quiz?`<div class="tool"><span class="sm" style="flex:1;padding:12px 14px">${quiz==='en'?'考拼写，这里不会帮你改，也不能用中文打':'考拼读，这里不能用中文打'}</span></div>`:`<div class="tool">${cfg('tools').map(k=>`<button data-p="go" data-v="${k}">${k==='edit'?'编辑':k==='kana'?'五十音':TOOLS[k]}</button>`).join('')}<button class="x" data-p="hide" aria-label="收起键盘">${ic('down')}</button></div>`;
  }
  /* 释义条 */
  let idle=null;
  async function idleWord(){if(idle)return idle;try{const k=Know.list('cn').concat(Know.due())[0]||(await keysOf(cfg('book')))[Math.random()*300|0];return idle=(await infoOf([k]))[0]}catch(e){return null}}
  const NOTE={cn:'记下了，不会读',back:'又不会读了，放回去',soon:'刚看过读音，过会儿再打对才算',ok:'会了',sp:'是不是想打'},NOTE_E={cn:'记下了，不会拼',back:'又拼错了，放回去',soon:'刚看过拼法，过会儿再打对才算'};
  const surf=x=>x.L==='en'?[[x.form?x.s:x.w,x.form?'':x.ipa||'']]:!x.form&&x.sr||x.ruby;
  function drawStrip(){
    const s=$('.strip',el);if(!s||quiz)return;const w=strip.w[strip.i];
    const aiB=inAI(T)?'':'<button class="a w" data-p="ai" aria-label="问 AI">AI</button>';
    if(strip.fix){const f=strip.fix;s.innerHTML=`<div class="tx fx"><div class="zh"><b lang="en">${spellDiff(f.t,f.l[0])}</b>　好像拼错了，点一下改成</div><div class="ws">${(b=>[...b.slice(0,2),'<button class="no" data-p="fx" data-v="-1">没拼错，记住它</button>',...b.slice(2)].join(''))(f.l.map((w,i)=>`<button data-p="fx" data-v="${i}" lang="en">${E(w)}</button>`))}</div></div>`+aiB;return}
    if(!w){s.innerHTML='<div class="tx"></div>'+aiB;if(!raw)idleWord().then(i=>{if(i&&!strip.w.length&&!raw){strip={w:[i],i:0,m:'',idle:1};drawStrip()}});return}
    const o=!strip.idle&&(w.L==='en'?LG()!=='en':LG()!=='ja');
    s.innerHTML=`<div class="tx"><div class="ws ${strip.w.length>1?'':'one'}" lang="ja">${strip.w.map((x,i)=>`<button data-p="w" data-v="${i}" class="${i===strip.i?'on':''}">${rubyH(surf(x))}</button>`).join('')}</div><div class="zh">${strip.m?`<em style="color:var(--ort)">${w.L==='en'&&NOTE_E[strip.m]||NOTE[strip.m]}</em>`:strip.idle?'<em>顺便记一个</em>':w.form?`<em>${E(w.form)}</em>`:''}${E(w.zh||(w.key?'':'词典里没有解释'))}</div></div>${o?`<button class="a w" data-p="inja" aria-label="输入这个词">输入</button>`:''}<button class="a" data-p="hear" aria-label="听">${ic('play')}</button><button class="a" data-p="star" aria-label="收藏" ${w.part?'disabled style="opacity:.3"':''}>${ic('star',Fav.has(w.key||w.w+'|'+(w.r||'')))}</button><button class="a w" data-p="study" ${w.key?'':'disabled style="opacity:.3"'}>学习</button>${aiB}`;
    const on=$('.ws .on',s);if(on&&strip.w.length>1)on.scrollIntoView({inline:'center',block:'nearest'});
  }
  const setStrip=(w,m='',i)=>{w=(w||[]).filter(Boolean);strip={w,i:i??Math.max(0,w.findIndex(x=>x.key)),m};drawStrip()};

  /* ---------- 转换 ---------- */
  let zhT=0;
  /* 猜「按偏了」要多算一会儿。算得快就一次出齐；手机慢（slMs 大）就先出平常的候选，手停一下再补上 */
  let slMs=0,flight=null,slT=0;
  const fly=async f=>{const t=performance.now();const p=f();flight=p.catch(()=>{});const me=flight;try{return await p}finally{if(flight===me)flight=null;fly.ms=performance.now()-t}};
  /* 词典一时没有回音（在重开，或者手机正忙）：打的字母先亮出来，不能让人觉得按了没反应 */
  let lateT=0,topRaw='';
  const soon=(my,k)=>{lateT=setTimeout(()=>{
    if(my!==no||!raw||raw===INK)return;if(lpS&&lpS.b)return soon(my,k);
    const one=[{t:raw,q:raw.length,seg:[],tag:'raw'}];
    if(k)res={pre:raw,x:one,wait:1};else{res=res&&res.x&&res.x.length?{...res,pre:raw}:{pre:raw,x:one};soon(my,1)}drawTop()},k?1250:250)};
  async function update(){
    clearTimeout(slT);clearTimeout(lateT);const my=++no;if(panel&&panel!=='cand'&&raw)panel='';
    if(raw)nxt=[];
    if(!raw){res=null;if(panel==='cand')panel='';drawTop();if(panel===''&&!$('.keys',el))drawBody();emit('raw','');return}
    const L=lang,nd=raw===INK?'mix':{zh:'zh',ja:'ja',en:'all'}[L];if((L==='zh'||ime||raw===INK)&&!Eng.ready(nd)){res=raw===INK?{pre:'',x:[],wait:1}:{pre:raw,x:[{t:raw,q:raw.length,seg:[],tag:'raw'}],wait:1};drawTop();
      /* 词典还没好，先把假名给出来，不用干等 */if(L==='ja')eng('kana',raw).then(k=>{if(my===no&&res&&res.wait&&k&&k!==raw){res={pre:k,kana:k,x:[{t:k,q:raw.length,seg:[],tag:'raw'},...res.x],wait:1};drawTop()}}).catch(()=>{});
      await Eng.stage(nd);if(my!==no)return}
    const M=mode(),wb=L==='zh'&&M==='wb';if(L==='zh'&&(wb||M==='sk')&&!await codeReady(M))return;if(my!==no)return;
    /* 打得比算得快：等手上这个算完，中间过时的就不算了 */
    soon(my,0);
    while(flight){await flight;if(my!==no)return}
    const near=slipOn()?tapsOf().map(a=>a&&a.l):null,two=near&&slMs>45,o=quiz?{pure:1}:L==='zh'?{m:M}:{};
    let r;try{r=raw===INK?await read():await fly(()=>eng(L,wb?raw.slice(0,4):raw,quiz?o:near&&!two?{...o,near}:{...o,noslip:1}));if(near&&!two&&raw!==INK&&raw.length>3)slMs=slMs*.8+fly.ms*.2}catch(e){r={pre:raw,c:raw===INK?[]:[{t:raw,q:raw.length,seg:[]}]}}
    if(my!==no)return;
    if(two){r.rd=res&&res.rd||[];r.old=1;slT=setTimeout(async()=>{if(my!==no)return;let q;try{q=await fly(()=>eng(L,raw,{...o,near}))}catch(e){return}slMs=slMs*.8+fly.ms*.2;if(my===no)fill(q)},Math.min(180,slMs))}
    await fill(r);
    async function fill(r){
    /* 手指正按在候选上，先别换掉它，不然这一下就点空了 */
    clearTimeout(lateT);while(lpS&&lpS.b){await new Promise(f=>setTimeout(f,40));if(my!==no)return}
    const x=r.c.slice();
    /* 五笔：第五码把前一个字顶上去；四码只有一个字就直接上 */
    if(wb&&(raw.length>4||r.uniq&&raw.length===4)){res={pre:raw,x:x.slice(0,1).map(c=>({...c,q:4}))};if(x.length&&(raw.length>4||r.uniq))return choose(0);raw=raw.slice(4);return update()}
    if(!quiz){
      const p=phrases().filter(([,p])=>p.k&&p.k===raw.toLowerCase());if(p.length)x.splice(Math.min(1,x.length),0,...p.map(([,p])=>({t:p.x,q:raw.length,x:'phr',seg:[]})));
      if(cfg('emo')&&emoIdx&&x[0]){const e=emoIdx.get(x[0].t)||(r.kana&&r.kana.length>1&&emoIdx.get(r.kana));if(e)x.splice(Math.min(3,x.length),0,{t:e,q:raw.length,x:'emoji',seg:[]})}
    }
    res={pre:r.pre,kana:r.kana,full:r.full,x,rd:quiz?[]:r.rd,old:r.old};drawTop();
    if(panel==='cand'){const g=$('.grid',el);if(g){g.innerHTML=candH(0);/* 换了一批词，从最上面看起 */if(topRaw!==raw)g.scrollTop=0}}else if(!$('.keys',el))drawBody();
    topRaw=raw;emit('raw',raw);
    if(quiz||!cfg('strip'))return;
    if(raw===INK)inkL=x[0]&&x[0].L||'';clearTimeout(zhT);zhT=setTimeout(()=>stripFor(x[0],my),L==='ja'?0:90);
    }
  }
  async function stripFor(c,my,mark){
    if(!c||!c.seg)return;let w=[],at;const L=c.L||lang;
    if(L==='ja')w=c.seg.length?await eng('words',c.seg):[];
    else if(L==='zh'){await Eng.stage('mix');w=await eng('zhToJa',c.t);if(!w.length){const z=await eng('zhWords',c.seg.length?c.seg.map(g=>g.s):[c.t]);w=z.w;at=z.i}else w=w.slice(0,8);if(Eng.ready('all')&&[...c.t].length<7){const n=w.length;w=[...w,...await eng('zhToEn',c.t,3)];if(!n)at=undefined}}
    else{if(!Eng.ready('all'))return;const n=res&&res.x[1];if(c.tag==='bad'){w=n&&!n.x?await eng('enWords',n.t):[];mark='sp'}else{w=await eng('enWords',c.t);if(!w.length&&n&&!n.x)w=await eng('enWords',n.t)}if(!w.length)mark=''}
    if(my!==undefined&&my!==no)return;setStrip(w.slice(0,12),mark||'',at>0&&at<w.length?at:undefined);
  }

  /* ---------- 输入 ---------- */
  const put=t=>{if(!T)return;const a=T.selectionStart??T.value.length,b=T.selectionEnd??a;T.setRangeText(t,a,b,'end');T.dispatchEvent(new InputEvent('input',{bubbles:true}));if(T.selectionEnd===T.value.length)T.scrollTop=T.scrollHeight;last=t};
  function choose(i){
    const c=candList()[i];if(!c)return;const M=mode(),L=c.L||lang,all=lang==='zh'&&res&&res.full||raw,whole=c.q>=raw.length,ink=raw===INK,code=lang==='zh'&&(M==='wb'||M==='sk');
    if(c.L&&L!=='en')unspace();put(c.t);emit('commit',{t:c.t,c,raw:all});if(c.L)inkL=L;
    if(!parts)parts={raw:all,t:'',seg:[]};parts.t+=c.t;parts.seg.push(...(c.seg||[]));
    if(!ink)learnAim(c);const was=raw;raw=whole?'':raw.slice(c.q);nxt=[];
    if(ink)inkClear();
    if(c.x!=='phr'&&c.x!=='emoji'&&!quiz&&!ink&&!priv()){
      const ks=L==='ja'?c.seg.map(g=>g.r+'|'+g.s):[L==='zh'?'z|'+c.t:'e|'+c.t.toLowerCase()];
      if(ks.length&&c.tag!=='raw'){eng('learn',ks);for(const k of ks)Store.set('hist',k,Store.get('hist',k,0)+1)}
      if(whole&&lang!=='en'&&!code&&(i>0||parts.t!==c.t)&&parts.raw.length>1){const k=(lang==='zh'?'z:':'')+parts.raw,v=parts.seg.map(({s,r,p,k,pen})=>({s,r,p,k,pen}));eng('raws',[[k,parts.t,v]]);Store.set('raw',k,{t:parts.t,s:v})}
      if(whole&&!code&&c.tag!=='next')remember(all,c);if(L==='en')trackEn(c,i,was);else track(c);
    }
    if(whole)parts=null;
    if(L==='en'&&whole&&c.x!=='emoji'&&!(ink&&c.t.length<2)&&!quiz&&!(T&&T.nosp)){put(' ');last=c.t+' ';after()}
    if(!raw)dirty=false;update();if(ink&&L!=='en')around(L);
  }
  /* 英文后面自动空的那一格，紧跟着写汉字假名就收回来 */
  const unspace=()=>{if(T&&/^\S+ $/.test(last)&&T.selectionStart===T.selectionEnd&&T.value.slice(0,T.selectionStart).endsWith(last)){const p=T.selectionStart;T.setRangeText('',p-1,p,'end')}};
  /* 自己拼出来的词记成新词；一个字一个字连着打出来的，第二次起也算 */
  let chain=[];
  function remember(all,c){
    const L=lang,t=parts.t,multi=t!==c.t,seg=parts.seg,o=[],one=!multi&&/^\p{Script=Han}$/u.test(t);
    if(c.tag==='raw'||seg.some(g=>g.k==='raw'))return;
    o.push({L,raw:parts.raw,t,seg,multi});
    if(one){
      const l=chain.length&&chain[0].L===L&&Date.now()-chain[chain.length-1].at<8000&&T&&T.value.slice(0,T.selectionStart).endsWith(chain.map(x=>x.t).join('')+t)?chain:[];
      chain=[...l.slice(-3),{L,t,seg,raw:all,at:Date.now()}];
      if(chain.length>1)o.push({L,raw:chain.map(x=>x.raw).join(''),t:chain.map(x=>x.t).join(''),seg:chain.flatMap(x=>x.seg),multi:true,half:true});
    }else chain=[];
    eng('learnWord',o).then(l=>{for(const [k,v] of l)Store.set('uw',k,v);
      const all=Store.all('uw');if(all.length>500){const x=all.sort((a,b)=>a[1].n-b[1].n||a[2]-b[2]).slice(0,60).map(z=>z[0]);x.forEach(k=>Store.del('uw',k));eng('uws',x.map(k=>[k,null]))}});
  }
  /* 记下每个词是用读音打的还是用中文打的 */
  async function track(c){
    if(lang!=='ja'||!c.seg.length)return;const wasDirty=dirty,my=no+1;let m='',at=-1;
    const w=await eng('words',c.seg);
    w.forEach((x,i)=>{if(!x.key||x.part)return;let by=x.by;if(by==='ok'&&(wasDirty||c.tag==='fix'||c.tag==='more'))by='';const r=Know.typed(x.key,by);if(r&&(!m||r==='cn'||r==='back')){m=r;at=i}});
    if(m)emit('know',{m,w:w[at]});
    if(!raw)setStrip(w.slice(0,12),m,at<0?undefined:at);
  }
  /* 英文：原样打对了算会拼，点了改正的算不会拼。拼错了还是打出去了，就在释义条上给几个改法 */
  async function trackEn(c,i,was){
    if(!Eng.ready('all')||c.x)return;const my=no+1,wasDirty=dirty,[w,bad]=await Promise.all([eng('enWords',c.t),i===0&&c.tag!=='next'?eng('enCheck',c.t):null]),x=w[0];let m='';
    if(x&&x.key&&!x.form&&c.tag!=='next'){const by=Coach.on()?'':c.tag==='fix'?'cn':i===0&&was.length>3&&!wasDirty&&(Store.get('rd',x.key)||Store.get('srs',x.key)||x.bk)?'ok':'';m=Know.typed(x.key,by);if(m)emit('know',{m,w:x})}
    if(raw||my!==no)return;if(bad&&bad.l.length){strip={w:[],i:0,m:'',fix:bad};drawStrip();emit('bad',bad)}else setStrip(w,m);
  }
  /* 接下来可能要打的词，放在候选栏里。按 × 回到工具栏 */
  let nxOff=0;
  function after(){if(LG()!=='en'||quiz||!cfg('ennext')||nxOff>1||!T||!Eng.ready('all'))return;const t=T,s=t.value.slice(0,t.selectionStart).slice(-60);eng('enNext',s).then(l=>{if(raw||T!==t||panel||LG()!=='en'||t.value.slice(0,t.selectionStart).slice(-60)!==s)return;nxt=l.map(w=>({t:w,q:0,seg:[{s:w,r:''}],tag:'next',...(inkOn()?{L:'en'}:{})}));drawTop()})}
  const noNext=()=>{if(nxt.length){nxt=[];if(!raw)drawTop()}};
  /* 没选词就要打别的：先把第一个候选放进去 */
  function flush(){if(!raw)return;if(raw===INK&&(reading||!candList().length)){inkClear();raw='';parts=null;update();return}const c=candList();if(quiz){put(res&&res.kana||raw);raw='';parts=null;update();return}if(c.length&&c[0].q>=raw.length)choose(0);else if(c.length){choose(0);if(raw){put(res&&res.kana||raw);raw='';parts=null;update()}}else{put(raw);raw='';update()}}
  const CY={か:'が',き:'ぎ',く:'ぐ',け:'げ',こ:'ご',さ:'ざ',し:'じ',す:'ず',せ:'ぜ',そ:'ぞ',た:'だ',ち:'ぢ',て:'で',と:'ど',つ:'っ',っ:'づ',づ:'つ',は:'ば',ひ:'び',ふ:'ぶ',へ:'べ',ほ:'ぼ',ば:'ぱ',び:'ぴ',ぶ:'ぷ',べ:'ぺ',ぼ:'ぽ',ぱ:'は',ぴ:'ひ',ぷ:'ふ',ぺ:'へ',ぽ:'ほ',や:'ゃ',ゆ:'ゅ',よ:'ょ',ゃ:'や',ゅ:'ゆ',ょ:'よ',あ:'ぁ',い:'ぃ',う:'ぅ',え:'ぇ',お:'ぉ',ぁ:'あ',ぃ:'い',ぅ:'ゔ',ゔ:'う',ぇ:'え',ぉ:'お',わ:'ゎ',ゎ:'わ'};
  for(const [a,b] of Object.entries({...CY}))if(/[がぎぐげござじずぜぞだぢでど]/.test(b))CY[b]=a;
  function small(){
    if(!raw)return toast('先打一个假名，再按「小」');
    const c=raw.slice(-1);if(CY[c]){raw=raw.slice(0,-1)+CY[c];update();return}
    const m=/(?:tsu|tu)$/.exec(raw);if(m){raw=raw.slice(0,m.index)+'っ';update();return}
    const y=/(^|[^a-z]|[aiueon])(ya|yu|yo|wa)$/.exec(raw);if(y){raw=raw.slice(0,raw.length-2)+{ya:'ゃ',yu:'ゅ',yo:'ょ',wa:'ゎ'}[y[2]];update();return}
    const v=/(^|[^a-z]|[aiueo])([aiueo])$/.exec(raw);if(v){raw=raw.slice(0,-1)+{a:'ぁ',i:'ぃ',u:'ぅ',e:'ぇ',o:'ぉ'}[v[2]];update();return}
    toast('这个假名没有小的');
  }
  /* 等手写认完再做。最多等三秒；认完以后要先让候选画出来，所以隔一拍。
     千万不能认完马上又去等：那样会一直转圈，整个键盘就卡死了 */
  const waitKey=f=>{const p=reading;let done=false;const go=()=>{if(done)return;done=true;if(reading===p)reading=null;f()};p.then(()=>setTimeout(go,0),()=>setTimeout(go,0));setTimeout(go,3000)};
  function key(k,alt){
    const i=k.indexOf(':'),a=i<0?k:k.slice(0,i),v=i<0?'':k.slice(i+1);
    /* 刚写完还没认出来就按了别的键：等一下 */
    if(raw===INK&&reading&&a!=='del'&&a!=='un'){waitKey(()=>key(k,alt));return}
    emit('key',k);if(a!=='c'&&a!=='sh')noNext();
    /* 英文选完词会自动空一格，后面紧跟标点就把那一格收回来 */
    const gap=t=>{if(LG()==='en'&&(inkOn()?/^[,.!?;:)，。？！、]$/:/^[,.!?;:)]$/).test(t))unspace()};
    if(alt){flush();gap(alt);put(alt);return}
    if(a==='c'){
      if(v==="'"&&!raw)return;let c=shift&&lang==='en'?v.toUpperCase():v;
      if(sec()){put(c);if(shift===1){shift=0;drawBody()}return}
      if(/[ゃゅょ]/.test(v)&&/[kgsztdnhbpmrj]$/.test(raw))c=(raw.endsWith('j')?'':'y')+{ゃ:'a',ゅ:'u',ょ:'o'}[v];
      if(!raw){dirty=false;parts=null}const ps=tapsOf().slice();for(const x of c)ps.push(c.length===1?tapN:null);raw+=c;tp={r:raw,n:ps};if(shift===1){shift=0;drawBody()}update();
    }else if(a==='del')del();
    else if(a==='sm')small();
    else if(a==='sh'){shift=(shift+1)%3;drawBody();if(shift===2)toast('大写锁定',700)}
    else if(a==='sp'){if(raw)flush();else put((inkOn()?/[ぁ-ヺ][^A-Za-z]{0,8}$/.test(T?T.value.slice(0,T.selectionStart).slice(-12):''):lang==='ja')?'　':' ')}
    else if(a==='en'){if(raw===INK)flush();else if(raw){put(lang==='ja'&&res&&res.kana?res.kana:raw);emit('commit',{t:res&&res.kana||raw,c:{seg:[]},raw});raw='';parts=null;dirty=false;update()}else if(T&&T.tagName==='TEXTAREA'&&T.id!=='aix')put('\n');else emit('enter',T)}
    else if(a==='t'){flush();gap(v);put(v);if(panel==='num'&&/[、。，？！]/.test(v)){panel='';drawBody()}}
    else if(a==='p'){openPanel(v)}
    else if(a==='l')v==='hw'?setHand():setLang(v);
    else if(a==='lang')setLang(inkOn()?lang:{ja:'zh',zh:'en',en:'ja'}[lang]);
    else if(a==='mv'){if(raw)flush();move(+v)}
    else if(a==='clr'){raw='';parts=null;update()}
    else if(a==='un')inkUndo();
    else if(a==='q')Calc.press(v);
    else if(a==='go')go(v);
    else if(a==='wa'){const all=W.t.every((x,i)=>x.b||W.on.has(i));W.on=new Set(all?[]:W.t.map((x,i)=>i).filter(i=>!W.t[i].b));drawSel()}
    else if(a==='wi'){const t=selText();if(!t)return toast('先选几个词');put(t);W.on.clear();drawSel(1);emit('ins',t)}
  }
  const openPanel=v=>{if(raw&&v!=='cand')flush();nxt=[];if(v==='kao'){panel='emoji';etab=10}else{panel=v;if(v==='emoji')etab=recent.length?0:1;if(v==='sym')etab=0}drawTop();drawBody();emit('panel',v)};
  const lock=()=>sec()?'密码只能用英文键盘':quiz?(quiz==='en'?'考拼写，只能用英文键盘':'考拼读，只能用日语键盘'):'';
  const keepSet=(k,v)=>{if(cfg(k)!==v)setCfg(k,v)};
  const turn=(l,h)=>{const m=lock();if(m)return toast(m);if(raw)flush();lang=l;hw=h;inkL='';nxt=[];inkClear();shift=0;panel='';if(T&&T.kbLang){T.kbLang=l;T.kbHw=h}else{keepSet(inAI(T)?'langAI':'lang',l);keepSet(hwKey(),h)}swap();if(h){keepSet('hwu',true);Hand.load()}else if(/^(wb|sk)$/.test(lay(l))&&l==='zh')codeReady(lay(l));emit('lang',h?'hw':l)};
  const setLang=v=>turn(v,false),setHand=()=>turn(lang,true);
  /* 中文或日语换一种键位 */
  const setLay=(v,l=lang)=>{if(raw)flush();raw='';parts=null;inkClear();setCfg(LK[l],v);shift=0;swap();emit('lay',v);if(v==='wb'||v==='sk')codeReady(v)};
  /* 码表用到才载入 */
  let codeMsg=0;
  async function codeReady(k){try{if(await eng('hasCode',k))return true;await eng('loadCode',k);return true}catch(e){if(Date.now()-codeMsg>4000){codeMsg=Date.now();toast('码表没有载入成功，检查一下网络')}return false}}
  function del(){noNext();if(panel==='calc')return Calc.del();if(raw===INK){inkClear();raw='';parts=null;update();return}if(raw){dirty=true;/* 九键点选过的读音，先变回数字 */const cut=lang==='zh'&&mode()==='9'&&/([a-z]+)'?$/.exec(raw);raw=cut?raw.slice(0,cut.index)+[...cut[1]].map(D9).join(''):raw.slice(0,-1);if(!raw)parts=null;update();return}if(!T)return;const a=T.selectionStart,b=T.selectionEnd;if(a!==b)T.setRangeText('',a,b,'end');else if(a>0){const c=[...new Intl.Segmenter().segment(T.value.slice(0,a))].pop().segment.length;T.setRangeText('',a-c,a,'end')}else{if(T.back)T.back();return}T.dispatchEvent(new InputEvent('input',{bubbles:true}))}
  const D9=c=>'22233344455566677778889999'[c.charCodeAt(0)-97];
  const move=n=>{if(!T)return;const p=Math.max(0,Math.min(T.value.length,(T.selectionEnd||0)+n));T.setSelectionRange(p,p)};
  function go(k){
    if(raw)flush();
    if(['fav','phr','emoji','sym','kao','more','clip','calc','lay'].includes(k))return openPanel(k);
    if(k==='picker')return NV.host.picker();if(away(k))return;
    emit('go',k);
    ({dic:()=>openDict(),rev:()=>Lesson.review(),edit:()=>ACT.kbset(),kana:()=>ACT.kana(),slang:()=>openSlang(),set:()=>{while(stack.length)closeTop(true);showTab('me')},tour:()=>ACT.tourMenu(),cn:()=>{while(stack.length)closeTop(true);ACT.cnlist()}}[k]||(()=>{}))();
  }
  /* 面板里的按钮 */
  const P={
    /* 点一个读音，就按它来 */rd:v=>{const x=res&&!res.old&&res.rd&&res.rd[+v];if(!x)return;buzz();raw=x[1];dirty=true;update();emit('rd',x)},
    cand:()=>{panel=panel==='cand'?'':'cand';drawTop();drawBody();emit('panel','cand')},hide:()=>{if(ime){flush();NV.host.hide();return}hide();syncNav()},go:v=>v==='fav'&&panel==='fav'?away('fav')||Lesson.drill(Store.all('fav').map(x=>x[0]).filter(k=>!k.startsWith('s:')),'收藏'):go(v),
    et:v=>{etab=+v;drawBody();emit('et',etab)},pickp:v=>{const p=phrases().find(([k])=>k===v);if(p)openWords(p[1].x,'phr')},pickw:v=>openWords(v==='d'?demo:clips[+v].x),clip1:v=>{const t=v==='d'?demo:clips[+v].x;put(t);emit('ins',t)},ins:v=>{put(v);emit('ins',v)},emo:v=>{put(v);if([...v].length<6||/\p{Emoji}/u.test(v)&&v.length<12){recent=[v,...recent.filter(x=>x!==v)].slice(0,32);try{localStorage.setItem('tubai.emo',JSON.stringify(recent))}catch(e){}}emit('emo',v)},
    bk:()=>openPanel(''),lay:v=>{const[l,x]=v.split(':');setLay(x,l)},ci:v=>{const t=Calc.text(v);if(!t)return toast('先算一个数');put((T&&/[\d币元铢]$/.test(T.value.slice(0,T.selectionStart))?' ':'')+t);emit('ins',t)},cs:()=>Calc.swap(),cr:()=>popMenu($('#cqx',el),Calc.rateMenu),cc:v=>popMenu($('#cq'+v,el),m=>Calc.curMenu(m,v)),
    newphr:()=>away('newphr')||ACT.phrEdit(''),slang1:v=>away('slang1:'+v)||ACT.slangOne(v),
    w:v=>{strip.i=+v;strip.m='';drawStrip()},hear:()=>{const w=strip.w[strip.i];if(w)say(w);emit('hear')},star:()=>{const w=strip.w[strip.i];if(w){Fav.toggle(w);drawStrip();emit('fav',w)}},
    ai:()=>{if(raw)flush();AI.open()},nx:()=>{nxOff++;noNext();if(nxOff===2)toast('不再显示了。想要的话，在键盘编辑里打开',2600)},
    fx:v=>{const f=strip.fix;if(!f)return;strip={w:[],i:0,m:''};if(+v<0){const k='en|'+f.t,x={r:[],o:f.t.toLowerCase(),n:1};Store.set('uw',k,x);eng('uws',[[k,x]]);toast('记住了，以后不标红');drawStrip();return}
      const w=f.l[+v];if(raw||!T){drawStrip();return}const p=T.selectionStart,h=T.value.slice(0,p),i=h.lastIndexOf(f.t);if(i<0||h.length-i-f.t.length>3){drawStrip();return}
      T.setRangeText(w,i,i+f.t.length,'preserve');const e=p+w.length-f.t.length;T.setSelectionRange(e,e);last=w+' ';T.dispatchEvent(new InputEvent('input',{bubbles:true}));emit('fx',w);
      eng('enWords',w).then(l=>{const x=l[0],m=x&&x.key&&!x.form?Know.typed(x.key,'cn'):'';if(!raw)setStrip(l,m)});after()},
    study:()=>{const w=strip.w[strip.i];if(w&&w.key){if(raw)flush();if(!away('word:'+w.key))openWord(w.key);emit('study',w.key)}},
    inja:()=>{const w=strip.w[strip.i];if(!w)return;if(raw){raw='';parts=null}else if(last&&T&&T.value.slice(0,T.selectionStart).endsWith(last)){const a=T.selectionStart;T.setRangeText('',a-last.length,a,'end')}put(w.w);const m=w.key?Know.typed(w.key,'cn'):'';strip.m=m;const keep=strip;update();strip=keep;drawStrip();emit('inja',w)},
  };
  /* ---------- 手指 ---------- */
  const act=new Map();let pop=null;
  const buzz=()=>{if(cfg('vib'))try{NV?NV.tap():navigator.vibrate&&navigator.vibrate(8)}catch(e){}if(cfg('snd'))tick()};
  let AC=null;const tick=()=>{try{AC=AC||new AudioContext();const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=1500;g.gain.setValueAtTime(.05,AC.currentTime);g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+.03);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+.03)}catch(e){}};
  const showPop=(b,t)=>{if(!pop){pop=document.createElement('div');pop.className='pop';el.append(pop)}const r=b.getBoundingClientRect(),q=el.getBoundingClientRect(),w=Math.max(46,r.width+6);pop.hidden=false;pop.textContent=t;pop.style.width=w+'px';pop.style.left=Math.max(0,Math.min(q.width-w,r.left-q.left+r.width/2-w/2))+'px';pop.style.top=(r.top-q.top-54)+'px'};
  const hidePop=()=>{if(pop){pop.remove();pop=null}};
  /* 手指按在哪：记下离旁边几个键多近，按偏了的时候引擎靠它猜。
     aim 是这双手平时偏多少（一个键宽是 1），打对的字越多越准，按下去的时候先补回来 */
  let KP=null,tapN=null,tp={r:'',n:[]},aim={n:0,x:0,y:0};try{aim={...aim,...JSON.parse(localStorage.getItem('tubai.aim')||'{}')}}catch(e){}
  const slipOn=()=>cfg('slip')&&!quiz&&!inkOn()&&lang!=='en'&&mode()==='26';
  const keyPos=()=>{const kr=$('.keys',el)?.getBoundingClientRect(),at=kr?[kr.left,kr.top,kr.width,kr.height].join():'';/* 上面多出释义条时键会整体挪动，要重新量 */if(KP&&KP.at===at)return KP;const o=[];for(const b of $$('.keys .k[data-k^="c:"]',el)){const c=b.dataset.k.slice(2);if(!/^[a-z]$/.test(c))continue;const r=b.getBoundingClientRect();o.push([c,r.left+r.width/2,r.top+r.height/2,r.width+5])}return KP=o.length>20?{at,l:o,w:o[0][3],m:new Map(o.map(k=>[k[0],k]))}:{at,l:[],w:1,m:new Map()}};
  const aimed=(x,y)=>{if(!slipOn()||aim.n<40)return[x,y];const w=keyPos().w,k=Math.min(1,aim.n/160),c=v=>Math.max(-.22,Math.min(.22,v))*k*w;return[x-c(aim.x),y-c(aim.y)]};
  const slipNear=(c,x,y)=>{const K=keyPos(),h=K.m.get(c);if(!h)return null;const d=k=>((x-k[1])/K.w)**2+((y-k[2])/K.w/1.15)**2,d0=d(h);
    return{x:(x-h[1])/K.w,y:(y-h[2])/K.w,c,l:K.l.filter(k=>k!==h).map(k=>[k[0],d(k)]).filter(k=>k[1]<2.6).sort((a,b)=>a[1]-b[1]).slice(0,5).map(([k,v])=>[k,Math.min(3,Math.max(0,(v-d0)*3))-1.2])}};
  /* 和 raw 一个一个对着的位置。选掉前半段、去掉后半段的时候跟着裁 */
  const tapsOf=()=>tp.r===raw?tp.n:tp.r&&raw&&tp.r.startsWith(raw)?tp.n.slice(0,raw.length):tp.r&&raw&&tp.r.endsWith(raw)?tp.n.slice(-raw.length):Array(raw.length).fill(null);
  function learnAim(c){
    const n=tapsOf(),to=c.tag==='fix'?c.to:raw;if(!to||to.length!==n.length||c.q<raw.length)return;const K=keyPos();let k=0;
    n.forEach((a,i)=>{if(!a)return;const h=K.m.get(a.c),t=K.m.get(to[i]);if(!h||!t)return;const x=a.x+(h[1]-t[1])/K.w,y=a.y+(h[2]-t[2])/K.w;if(Math.abs(x)>1.3||Math.abs(y)>1.6)return;const q=Math.max(.012,1/(aim.n+20));aim.x+=(x-aim.x)*q;aim.y+=(y-aim.y)*q;aim.n++;k++});
    if(k)try{localStorage.setItem('tubai.aim',JSON.stringify(aim))}catch(e){}
  }
  const near=(x,y)=>{let e=document.elementFromPoint(x,y);let k=e&&e.closest('.k[data-k]');if(k)return k;if(!e||!e.closest('.keys'))return null;let bd=1e9;for(const c of $$('.keys .k[data-k]',el)){const r=c.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));if(d<bd){bd=d;k=c}}return bd<14?k:null};
  function up(id,cancel){
    const s=act.get(id);if(!s)return;act.delete(id);clearTimeout(s.t);clearInterval(s.r);s.b.classList.remove('dn');hidePop();
    if(cancel||s.done)return;
    if(s.k.startsWith('f:')){const c=FL[s.k.slice(2)][s.dir||0];if(/[、。？！…（）]/.test(c)){flush();put(c);emit('key',s.k)}else key('c:'+c);return}
    tapN=s.nr;key(s.k,s.alt);tapN=null;
  }
  el.addEventListener('pointerdown',e=>{
    eat=0;if(e.button)return;closeMenu(e);lpDone=false;
    if(e.target.closest('.lsel')){e.preventDefault();for(const id of [...act.keys()])up(id,true);const s={pick:1,mv:1,done:true,b:e.target,x:e.clientX,y:e.clientY};act.set(e.pointerId,s);try{el.setPointerCapture(e.pointerId)}catch(x){}pickAt(e);return}
    if(e.target.closest('.chips'))return chipDown(e);
    if(e.target.closest('.hw'))return inkDown(e);
    const ci=e.target.closest('[data-p=ci]');if(ci){lp=setTimeout(()=>{lpDone=true;buzz();const t=Calc.text(ci.dataset.v);if(!t)return toast('先算一个数');addClip(t);navigator.clipboard?navigator.clipboard.writeText(t).then(()=>toast('复制好了'),()=>toast('放进键盘的剪贴板了')):toast('放进键盘的剪贴板了')},420);lpS={x:e.clientX,y:e.clientY};return}
    const cl=e.target.closest('[data-p=clip1]');if(cl&&cl.dataset.v!=='d'){lp=setTimeout(()=>{lpDone=true;buzz();clipMenu(cl)},420);lpS={x:e.clientX,y:e.clientY};return}
    const ph=e.target.closest('[data-ph]');if(ph){lp=setTimeout(()=>{lpDone=true;buzz();const p=phrases().find(([k])=>k===ph.dataset.ph);if(p)openWords(p[1].x,'phr')},420);lpS={x:e.clientX,y:e.clientY};return}
    const c=e.target.closest('[data-c]');if(c){const s={b:c,id:e.pointerId,x:e.clientX,y:e.clientY};lp=setTimeout(()=>{lpDone=true;candMenu(c)},420);lpS=s;return}
    if(e.target.closest('.rdc'))return;
    const [ax,ay]=e.target.closest('.keys')?aimed(e.clientX,e.clientY):[e.clientX,e.clientY];const b=near(ax,ay)||near(e.clientX,e.clientY);if(!b)return;e.preventDefault();
    for(const id of [...act.keys()])up(id);
    const k=b.dataset.k,s={b,k,x:e.clientX,y:e.clientY,dir:0,nr:k.startsWith('c:')&&slipOn()?slipNear(k.slice(2),e.clientX,e.clientY):null};act.set(e.pointerId,s);try{el.setPointerCapture(e.pointerId)}catch(x){}
    b.classList.add('dn');buzz();
    if((k.startsWith('c:')||k.startsWith('q:'))&&!b.classList.contains('f')&&!b.classList.contains('en'))showPop(b,lang==='zh'&&mode()==='sk'&&k[0]==='c'?BH[k[2]]:b.dataset.s&&k[2]===b.dataset.s?b.dataset.s:shift?k.slice(2).toUpperCase():k.slice(2));
    if(k.startsWith('f:'))showPop(b,FL[k.slice(2)][0]);
    if(k==='del'){del();s.done=true;s.t=setTimeout(()=>{s.r=setInterval(del,55)},380)}
    else if(k==='lang')s.t=setTimeout(()=>pickOpen(s),230);
    else if(b.dataset.s&&!(lang==='zh'&&mode()==='9'&&k.startsWith('c:')))s.t=setTimeout(()=>{s.alt=b.dataset.s;showPop(b,s.alt);buzz()},360);
  });
  el.addEventListener('pointermove',e=>{
    if(cg&&cg.id===e.pointerId)return chipMove(e);
    if(H.id===e.pointerId)return inkMove(e);
    if(lpS&&Math.hypot(e.clientX-lpS.x,e.clientY-lpS.y)>9){clearTimeout(lp);lpS=null}
    const s=act.get(e.pointerId);if(s&&s.pick){if(s.mv||Math.hypot(e.clientX-s.x,e.clientY-s.y)>10){s.mv=1;pickAt(e)}return}if(!s||s.done)return;const dx=e.clientX-s.x,dy=e.clientY-s.y;
    if(s.k.startsWith('f:')){const d=Math.max(Math.abs(dx),Math.abs(dy))<16?0:Math.abs(dx)>Math.abs(dy)?(dx<0?1:3):(dy<0?2:4);if(d!==s.dir){s.dir=d;showPop(s.b,FL[s.k.slice(2)][d])}}
    else if(s.k==='sp'&&!raw){const n=Math.trunc((e.clientX-(s.lx??s.x))/11);if(n){s.moved=true;move(n);s.lx=(s.lx??s.x)+n*11}if(s.moved)s.done=false,s.skip=true}
    else if(s.k==='lang'){if(Math.hypot(dx,dy)>12){pickOpen(s);if(s.pick)pickAt(e)}}
    else if(s.b.dataset.s&&dy<-26&&Math.abs(dx)<24&&!s.alt&&!(lang==='zh'&&mode()==='9')){s.alt=s.b.dataset.s;clearTimeout(s.t);showPop(s.b,s.alt)}
  });
  el.addEventListener('pointerup',e=>{if(cg&&cg.id===e.pointerId)return chipUp();if(H.id===e.pointerId)return inkUp();const mine=!lpS||lpS.id===undefined||lpS.id===e.pointerId,cb=mine&&lpS&&lpS.b;if(mine){clearTimeout(lp);lpS=null}/* 候选：抬手就选中。别的手指抬起来不算 */if(cb&&!lpDone){eat=performance.now()+400;buzz();choose(+cb.dataset.c);return}const s=act.get(e.pointerId);up(e.pointerId,s&&s.skip);if(s&&s.pick)pickUp(s)});
  el.addEventListener('pointercancel',e=>{if(cg&&cg.id===e.pointerId)return chipUp(1);if(H.id===e.pointerId)return inkUp();if(!lpS||lpS.id===undefined||lpS.id===e.pointerId){clearTimeout(lp);lpS=null}const s=act.get(e.pointerId);up(e.pointerId,true);if(s&&s.pick&&s.mv)closeMenu()});
  el.addEventListener('mousedown',e=>{if(!e.target.closest('textarea,a'))e.preventDefault()});
  el.addEventListener('contextmenu',e=>{if(!e.target.closest('textarea'))e.preventDefault()});
  let lp=0,lpS=null,lpDone=false,eat=0;
  /* 手指滑到键盘外面才抬起来，上面收不到。按着的东西都要放开，不然后面的候选出不来、键一直按着 */
  for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(e.target.closest&&e.target.closest('#kb'))return;if(lpS&&(lpS.id===undefined||lpS.id===e.pointerId)){clearTimeout(lp);lpS=null}if(act.has(e.pointerId))up(e.pointerId,true);if(H.id===e.pointerId)inkUp();if(cg&&cg.id===e.pointerId)chipUp(1)});
  const release=()=>{clearTimeout(lp);lpS=null;for(const id of [...act.keys()])up(id,true);if(H.id>=0)inkUp();if(cg)chipUp(1);closeMenu()};
  /* 抬手已经选好了，浏览器随后补的那一下点击会落在新换出来的按钮上，不要 */
  el.addEventListener('click',e=>{if(performance.now()<eat&&(e.detail||e.pointerType)){eat=0;e.stopPropagation();e.preventDefault()}},true);
  el.addEventListener('click',e=>{
    const c=e.target.closest('[data-c]');if(c){lpDone=false;/* 手指点的已经在抬手时处理过，这里只管读屏和实体键盘 */if(e.detail===0&&!e.pointerType){buzz();choose(+c.dataset.c)}return}
    const p=e.target.closest('[data-p]');if(p&&!p.disabled){if(lpDone){lpDone=false;return}P[p.dataset.p]&&P[p.dataset.p](p.dataset.v);return}
    /* 读屏和实体键盘触发的点击。安卓刚启动时手指点的 detail 也会是 0，所以还要看是不是手指 */
    const k=e.target.closest('.k[data-k]');if(k&&e.detail===0&&!e.pointerType)key(k.dataset.k);
  });
  /* 长按候选词 */
  let menu=null;
  const closeMenu=e=>{if(menu&&!(e&&menu.contains(e.target))){menu.remove();menu=null}};
  document.addEventListener('pointerdown',e=>{if(menu&&!el.contains(e.target))closeMenu(e)});
  /* 选键盘：按住「中日英」，四个大格子出现在它上面。不用抬手，滑到哪个就是哪个，松手就换；
     不滑直接松手，格子留着，再点一下也行。要画在键盘里面：在别的 App 里，超出键盘的地方点不到 */
  const PK=[['zh','中文'],['ja','日语'],['en','英文'],['hw','手写']];
  function pickOpen(s){
    clearTimeout(s.t);if(s.pick)return;s.done=true;const m=lock();if(m)return toast(m);if(raw)flush();s.pick=1;buzz();closeMenu();hidePop();
    const r=s.b.getBoundingClientRect(),q=el.getBoundingClientRect(),now=inkOn()?'hw':lang;menu=document.createElement('div');menu.className='lsel';menu.style.bottom=(q.bottom-r.top+4)+'px';menu.setAttribute('role','menu');
    menu.innerHTML=PK.map(([k,n])=>`<button role="menuitem" data-l="${k}" class="${k===now?'now':''}"><b>${n}</b><small>${k==='hw'?'中日英':layN(k)}</small></button>`).join('');
    el.append(menu);emit('menu','lang');menu.onclick=e=>{const b=e.target.closest('[data-l]');if(b&&e.detail===0&&!e.pointerType){closeMenu();key('l:'+b.dataset.l)}};
  }
  /* 手指在格子上、在格子下面那一排，都算选中正上方那个；往上离开太远就不选 */
  function pickAt(e){
    if(!menu||!menu.matches('.lsel'))return;const r=menu.getBoundingClientRect(),B=[...menu.children],i=e.clientY<r.top-46?-1:Math.max(0,Math.min(B.length-1,Math.floor((e.clientX-r.left)/r.width*B.length)));
    B.forEach((b,k)=>{const on=k===i;if(on&&!b.classList.contains('hv'))buzz();b.classList.toggle('hv',on)});
  }
  function pickUp(s){
    if(!menu||!menu.matches('.lsel'))return;const b=menu.querySelector('.hv');if(!s.mv)return;closeMenu();if(b&&!b.classList.contains('now'))key('l:'+b.dataset.l);
  }
  function popMenu(b,f){closeMenu();menu=document.createElement('div');menu.className='menu';const r=b.getBoundingClientRect(),q=el.getBoundingClientRect(),g=f(menu);menu.style.left=Math.max(6,Math.min(q.width-216,r.left-q.left))+'px';menu.style.top=(r.bottom-q.top)+'px';menu.style.maxHeight=(q.bottom-r.bottom-8)+'px';el.append(menu);menu.onclick=e=>{const m=e.target.closest('[data-m]');if(!m)return;closeMenu();g(m.dataset.m)}}
  async function candMenu(b){
    buzz();const c=candList()[+b.dataset.c];if(!c||c.x)return;
    const L=c.L||lang,w=L==='ja'?(await eng('words',c.seg)).filter(x=>!x.part):L==='zh'?await eng('zhToJa',c.t):await eng('enWords',c.t);
    closeMenu();const f=w.find(x=>x.key)||w[0]||{w:c.t,r:'',ruby:[[c.t,'']],zh:''};
    menu=document.createElement('div');menu.className='menu';const r=b.getBoundingClientRect(),q=el.getBoundingClientRect();
    menu.innerHTML=`<div class="h"><span lang="ja">${rubyH(f.ruby)}</span><br>${E(f.zh||'词典里没有解释')}</div><button data-m="fav">${Fav.has(f.key||f.w+'|'+(f.r||''))?'取消收藏':'收藏'}</button><button data-m="hear">听发音</button>${f.key?'<button data-m="study">去学这个词</button>':''}<button data-m="forget">以后别排在前面</button>`;
    menu.style.left=Math.max(6,Math.min(q.width-216,r.left-q.left))+'px';menu.style.bottom=(q.bottom-r.top+4)+'px';el.append(menu);emit('menu',f);
    menu.onclick=e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;
      if(m==='fav'){Fav.toggle(f);emit('fav',f);drawStrip()}if(m==='hear'){say(f);emit('hear');return}if(m==='study'){flush();if(!away('word:'+f.key))openWord(f.key);emit('study',f.key)}
      if(m==='forget'){Store.del('uw',lang+'|'+c.t);eng('uws',[[lang+'|'+c.t,null]]);for(const g of c.seg){const k=lang==='ja'?g.r+'|'+g.s:lang==='en'?'e|'+g.s.toLowerCase():'z|'+g.s;Store.del('hist',k);eng('forget',k)}Store.del('raw',(lang==='zh'?'z:':'')+raw);eng('raws',[[(lang==='zh'?'z:':'')+raw,'']]);toast('好，记住了');update()}
      closeMenu()};
  }

  /* ---------- 剪贴板和选词 ---------- */
  /* 只记在这台手机里，也不进备份。最多 30 条 */
  let clips=[],demo='',W={x:'',t:[],on:new Set()},cg=null;
  try{clips=JSON.parse(localStorage.getItem('tubai.clip')||'[]')}catch(e){}
  const saveClips=()=>{try{localStorage.setItem('tubai.clip',JSON.stringify(clips))}catch(e){}};
  function addClip(t){t=(t||'').trim().slice(0,3000);if(!t)return;clips=[{x:t,t:Date.now()},...clips.filter(c=>c.x!==t)].slice(0,30);saveClips();if(panel==='clip')drawBody()}
  const FROM='#note,#aiq,#aix,#cpaste,#kbtry';
  document.addEventListener('paste',e=>{const t=e.target;if(!t.matches||!t.matches(FROM))return;const x=e.clipboardData&&e.clipboardData.getData('text/plain');if(!x)return;addClip(x);if(t.id==='cpaste'){e.preventDefault();openWords(x.trim().slice(0,3000));if(T)T.focus({preventScroll:true})}});
  for(const n of['copy','cut'])document.addEventListener(n,e=>{const t=e.target;if(t.matches&&t.matches(FROM))addClip(t.value.slice(t.selectionStart,t.selectionEnd));else if(t.closest&&!t.closest('input,textarea'))addClip(String(getSelection()))});
  function clipH(b){
    const l=[...(demo?[[demo,'d']]:[]),...clips.map((c,i)=>[c.x,i])];
    b.innerHTML=`<div class="panel" style="flex:1"><textarea id="cpaste" rows="1" inputmode="none" autocomplete="off" aria-label="粘贴到这里" placeholder="长按这里，选「粘贴」"></textarea>${l.map(([x,i])=>`<div class="cl"><button class="g" data-p="clip1" data-v="${i}"><span>${E(x.slice(0,160))}</span></button><button class="w" data-p="pickw" data-v="${i}">选词</button></div>`).join('')||'<p class="pad sm">在这里复制、粘贴过的话都会留下。点整条就打出来，点「选词」可以只挑几个词。</p>'}${clips.length?'<p class="pad sm">长按一条，可以存成常用语或者删掉。</p>':''}</div>${kbar()}`;
  }
  function clipMenu(b){
    closeMenu();const c=clips[+b.dataset.v];if(!c)return;menu=document.createElement('div');menu.className='menu';const r=b.getBoundingClientRect(),q=el.getBoundingClientRect();
    menu.innerHTML='<button data-m="phr">存成常用语</button><button data-m="del">删掉这条</button><button data-m="all">全部清空</button>';
    menu.style.left='16px';menu.style.top=Math.max(4,Math.min(q.height-150,r.top-q.top+30))+'px';el.append(menu);
    menu.onclick=e=>{const m=e.target.closest('[data-m]')?.dataset.m;if(!m)return;closeMenu();
      if(m==='phr'){Store.set('phr','p'+Date.now(),{l:'',x:c.x,k:'',o:Date.now()});toast('存进常用语了')}else{clips=m==='all'?[]:clips.filter(x=>x!==c);saveClips();drawBody()}};
  }
  /* 分词：日语用自己的词典切，中文和英文用手机自带的分词器 */
  const SG={};const sgm=l=>SG[l]||(SG[l]=new Intl.Segmenter(l,{granularity:'word'}));
  /* 地址按填表格的格子拆：邮编、都道府県、市区町村、町名、番地、楼名、房号。不是地址就返回 null */
  const JCITY='(?:市川市|市原市|四日市市|廿日市市|野々市市|[^\\d０-９\\s市]{1,6}市)',NUM='[\\d０-９]+|[一二三四五六七八九十]+(?=丁目)';
  const JAD=new RegExp(`(〒?)\\s*(\\d{3}[-－ー]?\\d{4})?[\\s　]*(東京都|北海道|京都府|大阪府|[\\u4e00-\\u9fff]{2,3}県)[\\s　]*(${JCITY}(?:[^\\d０-９\\s区市]{1,5}区)?|[^\\d０-９\\s区市郡]{1,5}区|[^\\d０-９\\s郡]{1,5}郡[^\\d０-９\\s]{1,6}?[町村]|[^\\d０-９\\s]{1,6}?[町村])?[\\s　]*(.*)$`);
  const CAD=/((?:[\u4e00-\u9fff]{2,7}?(?:省|自治区|特别行政区))?)((?:[\u4e00-\u9fff]{2,7}?(?:市|自治州|地区))?)((?:[\u4e00-\u9fff]{1,7}?(?:新区|区|县|旗|市))?)((?:[\u4e00-\u9fff]{1,7}?(?:街道|镇|乡))?)((?:[\u4e00-\u9fff0-9]{1,10}?(?:大道|路|街|巷|弄|胡同))?)(.*)$/;
  function cutAddr(l){
    const o=[],put=(...a)=>a.forEach(s=>s&&o.push(/^[\s　]+$/.test(s)?{s,b:1}:{s})),room=s=>{/* 楼名和房号 */const m=/^(.*?[^\d０-９\-－ー\s　])[\s　]*((?:[A-Za-z]?[-－]?[\d０-９]+[A-Za-z]?)(?:号室|号|室)?)$/.exec(s.trim());m?put(m[1],m[2]):put(s.trim())};
    let m=JAD.exec(l);
    if(m&&(m[2]||m[4])){
      const [,yu,zip,ken,shi,rest]=m,pre=l.slice(0,m.index);
      const r=new RegExp(`^((?:(?!${NUM}).)*)((?:(?:${NUM})(?:丁目|番地の?|番|号(?!室)|条[東西南北]?|[-－‐−ー](?=[\\d０-９]))?)*)(.*)$`).exec(rest)||[,rest,'',''];
      let [,cho,ban,bld]=r;if(/[東西南北]$/.test(cho)&&/条/.test(ban)){ban=cho.slice(-1)+ban;cho=cho.slice(0,-1)}
      return{pre,o:(put(yu,zip,ken,shi,cho.trim(),ban),bld.trim()&&(o.push({s:' ',b:1}),room(bld)),o)};
    }
    if(/[\u3041-\u30ff]/.test(l))return null;
    const i=l.search(/[\u4e00-\u9fff]{2,7}?(?:省|市|自治区)/);if(i<0||!/\d/.test(l))return null;
    m=CAD.exec(l.slice(i));if(!m||!(m[1]||m[2])||!(m[3]||m[5]))return null;
    put(m[1],m[2],m[3],m[4],m[5]);for(const p of m[6].split(/([\s　]+|\d+(?:-\d+)*(?:号楼|号院|号|栋|幢|座|单元|楼|层|室|弄)?)/))put(p);
    return{pre:l.slice(0,i),o};
  }
  async function cutWords(x){
    const out=[],ja=/[ぁ-んァ-ヶ]/.test(x);
    for(const [li,ln] of x.split(/\r?\n/).entries()){
      if(li)out.push({s:'\n',b:2});const l=/[ぁ-んァ-ヶ]/.test(ln)?'ja':ja&&!/[\u4e00-\u9fff]/.test(ln)?'ja':'zh';let part=[];const ad=cutAddr(ln);
      /* 网址、邮箱、电话、时间不拆开 */
      for(const p of (ad?ad.pre:ln).split(/(https?:\/\/[^\s\u3000-\u9fff]+|[\w.+-]+@[\w-]+\.[\w.-]+|\d[\d\-:.,/]*\d)/)){if(!p)continue;if(/^(https?:|[\w.+-]+@|\d[\d\-:.,/]*\d$)/.test(p))part.push({s:p});else if(l==='ja'&&Eng.ready('mix'))for(let i=0;i<p.length;i+=200)part.push(...await eng('cut',p.slice(i,i+200)));else for(const g of sgm(l).segment(p))part.push({s:g.segment})}
      if(ad)part.push(...ad.o);
      for(const g of part)out.push(/^\s+$/.test(g.s)?{s:g.s,b:1}:g);
    }
    return out;
  }
  async function openWords(x,from='clip'){W={x,t:[],on:new Set(),from};panel='words';drawTop();drawBody();const w=W,t=await cutWords(x);if(W!==w)return;w.t=t;if(panel==='words')drawBody();if(w.want){w.on=new Set(w.want);drawSel()}emit('panel','words')}
  function wordsH(b){
    b.innerHTML=`<div class="chips panel" style="flex:1">${W.t.map((g,i)=>g.b===2?'<i></i>':g.b?'':`<button data-w="${i}" class="${W.on.has(i)?'on':''}${/^[\p{P}\p{S}]+$/u.test(g.s)?' p':''}">${g.ruby?`<span lang="ja">${rubyH(g.ruby)}</span>`:E(g.s)}</button>`).join('')}</div><div class="kr kbar">${fk('p:'+(W.from||'clip'),'返回',{f:1.5})}${fk('wa','全选',{f:1.5})}${fk('en','回车',{f:1.1,h:entH()})}${fk('del','删除',{f:1.3,h:ic('del')})}${fk('wi','输入',{f:2.4,c:'en'})}</div>`;
  }
  const selText=()=>{const l=[...W.on].sort((a,b)=>a-b);return l.map((i,n)=>{let s=W.t[i].s;if(n){let k=i-1,g='';while(k>=0&&W.t[k].b)g=W.t[k--].s+g;if(k===l[n-1])s=g+s}return s}).join('')};
  let selT=0;
  function drawSel(q){
    for(const b of $$('.chips [data-w]',el))b.classList.toggle('on',W.on.has(+b.dataset.w));
    const all=$('[data-k="wa"]',el);if(all)all.textContent=W.t.length&&W.t.every((x,i)=>x.b||W.on.has(i))?'不选':'全选';
    clearTimeout(selT);if(q)return;selT=setTimeout(async()=>{const t=selText(),l=[...W.on].sort((a,b)=>a-b).map(i=>W.t[i]);if(!t||panel!=='words'||!Eng.ready('mix'))return;let w=[];const sg=l.flatMap(x=>x.seg||[]).filter(x=>x.r);if(sg.length)w=await eng('words',sg);if(!w.some(x=>x.key||x.part)){const z=await eng('zhToJa',t);if(z.length)w=z}if(w.length)setStrip(w.slice(0,12))},130);
  }
  /* 点一下选一个；按住（或者直接横着滑）滑到哪选到哪；竖着滑是翻页。从选中的词开始滑就是取消 */
  const chipAt=(x,y)=>{let r=-1;for(const b of $$('.chips [data-w]',el)){const q=b.getBoundingClientRect();if(q.bottom<y||(q.top<=y&&q.left<=x))r=+b.dataset.w;else if(r<0)r=+b.dataset.w}return r};
  function chipDown(e){
    const c=e.target.closest('.chips'),b=e.target.closest('[data-w]');cg={id:e.pointerId,c,x:e.clientX,y:e.clientY,st:c.scrollTop,i:b?+b.dataset.w:-1,m:'',base:new Set(W.on)};
    try{el.setPointerCapture(e.pointerId)}catch(x){}
    const g=cg;g.t=setTimeout(()=>{if(cg===g&&!g.m)chipSel()},190);
  }
  function chipSel(){const g=cg;clearTimeout(g.t);if(g.i<0)g.i=chipAt(g.x,g.y);if(g.i<0)return;g.m='sel';g.on=!g.base.has(g.i);buzz();chipTo(g.i)}
  function chipTo(j){const g=cg;if(j<0||j===g.j)return;g.j=j;const a=Math.min(g.i,j),b=Math.max(g.i,j);W.on=new Set(g.base);for(let k=a;k<=b;k++)if(!W.t[k].b)g.on?W.on.add(k):W.on.delete(k);drawSel()}
  function chipMove(e){
    const g=cg,dx=e.clientX-g.x,dy=e.clientY-g.y;g.cx=e.clientX;g.cy=e.clientY;
    if(!g.m){const can=g.c.scrollHeight>g.c.clientHeight+2;if(can&&Math.abs(dy)>9&&Math.abs(dy)>Math.abs(dx)){clearTimeout(g.t);g.m='scroll'}else if(Math.hypot(dx,dy)>9)chipSel()}
    if(g.m==='scroll'){g.c.scrollTop=g.st-dy;return}
    if(g.m!=='sel')return;chipTo(chipAt(e.clientX,e.clientY));
    const r=g.c.getBoundingClientRect(),v=g.cy<r.top+22?-1:g.cy>r.bottom-22?1:0;clearInterval(g.s);
    if(v)g.s=setInterval(()=>{g.c.scrollTop+=v*7;if(cg===g)chipTo(chipAt(g.cx,g.cy))},24);
  }
  function chipUp(x){const g=cg;cg=null;clearTimeout(g.t);clearInterval(g.s);if(x){if(g.m==='sel'){W.on=g.base;drawSel()}return}if(!g.m&&g.i>=0){buzz();W.on.has(g.i)?W.on.delete(g.i):W.on.add(g.i);drawSel()}if(g.m!=='scroll')emit('sel',W.on.size)}

  /* ---------- 手写 ----------
     写完一笔就认一次；停一下，字变淡，再下笔就把前一个打出去，接着写下一个 */
  const Hand=(()=>{let w=null,n=0,bad=0;const wait=new Map();
    const call=(fn,...args)=>{if(!w){w=new Worker('hand.js');w.onmessage=({data:d})=>{const x=wait.get(d.id);wait.delete(d.id);if(x)d.err?x[1](new Error(d.err)):x[0](d.r)};w.onerror=()=>{for(const x of wait.values())x[1](new Error('hand'));wait.clear();w=null}}
      /* 太久没有回音就换一个新的，不然后面写的字都在等它 */const x=w,over=setTimeout(()=>{if(w===x){x.terminate();x.onerror()}},fn==='load'?20000:6000);return new Promise((a,b)=>{const id=++n,k=f=>v=>{clearTimeout(over);f(v)};wait.set(id,[k(a),k(b)]);w.postMessage({id,fn,args})})};
    const load=()=>call('load').catch(()=>{if(Date.now()-bad>4000){bad=Date.now();toast('手写的字形没有载入成功，检查一下网络')}});
    /* 用过手写的人，键盘一启动就先把字形备好 */if(ime)Eng.stage('all').then(()=>setTimeout(()=>{if(cfg('hwu'))load()},4000));
    return{call,load}})();
  const H={ink:[],cur:null,id:-1,done:false,t:0,cv:null};let reading=null;
  const inkBox=k=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const s of k)for(const[x,y]of s){a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=Math.max(d,y)}return Math.max(c-a,d-b)};
  /* 上一笔还没认完又写了一笔：等它认完，只认最新的，中间的跳过。手机慢也不会越积越多 */
  let busy=Promise.resolve();
  const recog=async ink=>{
    const h=H.cv&&H.cv.clientHeight||156,z=inkBox(ink),tiny=z<h*.2;
    try{const job=Hand.call('both',ink.map(s=>s.map(p=>p.slice())),tiny);busy=job.catch(()=>{});const l=await job;return await eng('hand',l,{lang,prev:T?T.value.slice(0,T.selectionStart).slice(-14):'',small:z<h*.42,tiny})}
    catch(e){Hand.load();return{pre:'',c:[]}}
  };
  const read=()=>{const my=no,ink=H.ink,p=(async()=>{await busy;return my!==no||!ink.length?{pre:'',c:[]}:recog(ink)})();reading=p;const end=()=>{if(reading===p)reading=null};p.then(end,end);return p};
  /* 停了好一会儿还没认出来（第一次用，字形还在载入），又开始写了：这是下一个字。前一个认完自己打出去，不和后面的叠在一起 */
  function late(){
    const ink=H.ink,p=reading;H.ink=[];raw='';parts=null;update();
    const j=(async()=>{let r=p&&await p;if(!r||!r.c.length)r=await recog(ink);const c=r.c[0];if(!c||!T)return;if(c.L!=='en')unspace();put(c.t);emit('commit',{t:c.t,c,raw:INK});inkL=c.L;if(c.L==='en'&&c.t.length>1&&!T.nosp){put(' ');last=c.t+' '}})();busy=j.catch(()=>{});
  }
  function inkInit(){
    const b=$('.hw',el);if(!b)return;const cv=$('canvas',b),r=b.getBoundingClientRect(),k=Math.min(3,devicePixelRatio||1);H.cv=cv;cv.width=r.width*k;cv.height=r.height*k;const g=cv.getContext('2d');g.scale(k,k);g.lineCap=g.lineJoin='round';inkDraw();Hand.load();
  }
  function inkDraw(){
    const cv=H.cv;if(!cv||!cv.isConnected)return;const g=cv.getContext('2d');g.clearRect(0,0,cv.clientWidth,cv.clientHeight);g.strokeStyle=g.fillStyle=getComputedStyle(el).color;g.globalAlpha=H.done?.35:1;g.lineWidth=4;
    for(const s of H.ink){if(s.length<2){g.beginPath();g.arc(s[0][0],s[0][1],2.6,0,7);g.fill();continue}g.beginPath();g.moveTo(s[0][0],s[0][1]);for(let i=1;i<s.length-1;i++)g.quadraticCurveTo(s[i][0],s[i][1],(s[i][0]+s[i+1][0])/2,(s[i][1]+s[i+1][1])/2);g.lineTo(s[s.length-1][0],s[s.length-1][1]);g.stroke()}
    cv.nextElementSibling.hidden=!!H.ink.length||!!H.used;
  }
  const inkClear=()=>{clearTimeout(H.t);H.ink=[];H.done=false;H.cur=null;inkDraw()};
  const inkAt=e=>{const r=H.cv.getBoundingClientRect();return[Math.round((e.clientX-r.left)*10)/10,Math.round((e.clientY-r.top)*10)/10]};
  function inkDown(e){
    e.preventDefault();if(H.id>=0&&H.id!==e.pointerId)inkUp();clearTimeout(H.t);
    if(H.done&&raw===INK){if(candList().length)choose(0);else{raw='';inkClear()}}
    else if(raw===INK&&reading&&H.ink.length&&performance.now()-H.up>850)late();
    H.id=e.pointerId;try{el.setPointerCapture(e.pointerId)}catch(x){}H.used=1;H.done=false;H.cur=[inkAt(e)];H.ink.push(H.cur);inkDraw();
  }
  function inkMove(e){if(!H.cur)return;const l=e.getCoalescedEvents&&e.getCoalescedEvents();for(const x of l&&l.length?l:[e]){const p=inkAt(x),q=H.cur[H.cur.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])>1.2)H.cur.push(p)}inkDraw()}
  function inkUp(){H.id=-1;if(!H.cur)return;H.cur=null;H.up=performance.now();if(!raw)parts=null;raw=INK;update();const w=()=>{H.t=setTimeout(async()=>{if(reading)await reading;const c=candList()[0];/* 英文一笔一笔连着写，多等一会儿 */if(c&&c.L==='en')await new Promise(r=>H.t=setTimeout(r,260));if(H.cur||!H.ink.length||n!==H.ink.length)return;H.done=true;inkDraw()},650)},n=H.ink.length;w()}
  function inkUndo(){if(!H.ink.length)return;clearTimeout(H.t);H.ink.pop();H.done=false;inkDraw();if(H.ink.length)update();else{raw='';update()}}
  /* 手写一个字一个字地出来，释义条看的是光标前面凑成的整个词。手写不算会读，也不算不会读 */
  async function around(L){const t=T;if(!t||!cfg('strip')||!Eng.ready('mix'))return;const s=t.value.slice(0,t.selectionStart).slice(-14);
    if(L==='zh'){const h=/[\u4e00-\u9fff]{2,4}$/.exec(s);for(let x=h?h[0]:'';x.length>1;x=x.slice(1)){const w=await eng('zhToJa',x);if(T!==t||raw)return;if(w.length)return setStrip(w.slice(0,8))}return}
    const w=await eng('analyze',s);if(w.length&&T===t&&!raw)setStrip(w,'',w.length-1)}

  /* ---------- 和文本框接上 ---------- */
  function show(t,re){if(!t)return;const nw=T!==t||re;T=t;if(nw&&raw){if(raw===INK)inkClear();raw='';parts=null}nxt=[];if(re)shift=0;quiz=t.hasAttribute('data-quiz')&&(t.dataset.quiz||'ja');lang=quiz||t.kbLang||(inAI(t)?cfg('langAI'):cfg('lang'));hw=t.kbLang?!!t.kbHw:!!cfg(hwKey());panel='';el.hidden=false;draw();$('#p-type').classList.remove('nokb');if(document.activeElement!==t)t.focus({preventScroll:true});setTimeout(()=>{if(T===t&&!stack.length||t.id==='kbtry')return;t.scrollIntoView({block:'nearest'})},60);syncNav()}
  function hide(){if(raw)flush();if(!$('#aibox').hidden){$('#aibox').hidden=true;el.classList.remove('rd')}el.hidden=true;panel='';closeMenu();$('#p-type').classList.add('nokb');if(T)T.blur();T=null;quiz=false}
  document.addEventListener('focusin',e=>{const t=e.target;if(t.matches&&t.matches('[data-kb]')&&(T!==t||el.hidden)){if(raw&&T)flush();show(t)}});
  document.addEventListener('focusout',()=>{setTimeout(()=>{const a=document.activeElement;if(T&&T.isConnected&&(a===document.body||!a)&&!el.hidden&&stack.length===0&&tab==='type')return;if(T&&!T.isConnected)T=null},0)});
  document.addEventListener('click',e=>{const t=e.target;if(t.matches&&t.matches('[data-kb]')&&(el.hidden||T!==t))show(t)});
  document.addEventListener('selectionchange',()=>{clearTimeout(zhT);if(!T||raw||el.hidden||T.selectionStart===T.selectionEnd)return;const s=T.value.slice(T.selectionStart,T.selectionEnd);zhT=setTimeout(async()=>{if(!Eng.ready('mix'))return;const w=await eng('analyze',s);if(w.length)setStrip(w)},160)});
  document.addEventListener('keydown',e=>{
    if(el.hidden||!T||e.target!==T||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;const k=e.key;
    if(/^[a-zA-Z]$/.test(k)||(k==="'"&&raw)){if(inkOn())setLang(lang);if(/^(9|sk)$/.test(mode())&&!(lang==='ja'&&mode()==='9')){setLay('26')}raw||(dirty=false,parts=null);raw+=k;update()}
    else if(k==='-'&&lang==='ja'&&raw)key('c:ー');
    else if(raw&&/^[1-9]$/.test(k))choose(+k-1);
    else if(raw&&k===' ')flush();
    else if(k==='Enter'&&(raw||T.tagName!=='TEXTAREA'||T.id==='aix'))key('en');
    else if(raw&&k==='Backspace')del();
    else if(raw&&k==='Escape'){raw='';parts=null;update()}
    else if(raw&&k.length===1){flush();put(k)}
    else return;
    e.preventDefault();
  });
  /* 键盘和软件是两个页面，另一边复制过的、用过的表情也要跟上 */
  addEventListener('storage',e=>{try{if(e.key==='tubai.clip'){clips=JSON.parse(e.newValue||'[]');if(panel==='clip')drawBody()}if(e.key==='tubai.emo')recent=JSON.parse(e.newValue||'[]')}catch(x){}});
  /* 在别的 App 里选中了字：释义条显示它的意思 */
  const peek=async s=>{if(!Eng.ready('mix')||s.length>60)return;const t=T,w=await eng('analyze',s);if(w.length&&T===t&&!raw)setStrip(w)};
  return{peek,release,again:()=>{if(raw&&raw!==INK)update()},TOOLS,LAY,layH,setLay,setHand,hand:inkOn,layout:mode,show,hide,refresh,flush,emit,on:f=>{subs.add(f);return()=>subs.delete(f)},visible:()=>!el.hidden,target:()=>el.hidden?null:T,setLang,openPanel,raw:()=>raw,lang:()=>lang,loadEmo,
    toText:t=>{T=t},clearRaw:()=>{inkClear();raw='';parts=null;update()},setRaw:v=>{if(raw===v)return;raw=v;parts=null;dirty=false;update()},panel:()=>panel==='emoji'&&etab===10?'kao':panel,openWords,addClip,demo:v=>{demo=v},selWords:(a,b)=>{W.want=[];for(let i=a;i<=b;i++)W.want.push(i);if(W.t.length&&!W.on.size){W.on=new Set(W.want);drawSel()}},setQuiz:v=>{quiz=v},
    roma:c=>({し:'shi',ち:'chi',つ:'tsu',ふ:'fu',じ:'ji',ぢ:'di',づ:'du',を:'wo',ん:'nn',あ:'a',い:'i',う:'u',え:'e',お:'o'})[c]||(()=>{const R={か:'k',さ:'s',た:'t',な:'n',は:'h',ま:'m',や:'y',ら:'r',わ:'w',が:'g',ざ:'z',だ:'d',ば:'b',ぱ:'p'};const rows=['かきくけこ','さしすせそ','たちつてと','なにぬねの','はひふへほ','まみむめも','や ゆ よ','らりるれろ','わ','がぎぐげご','ざじずぜぞ','だぢづでど','ばびぶべぼ','ぱぴぷぺぽ'];if(c.length>1){const b={き:'ky',し:'sh',ち:'ch',に:'ny',ひ:'hy',み:'my',り:'ry',ぎ:'gy',じ:'j',び:'by',ぴ:'py'}[c[0]];return b+{ゃ:'a',ゅ:'u',ょ:'o'}[c[1]]}for(const r of rows){const i=r.indexOf(c);if(i>=0)return R[r[0]]+'aiueo'[i]}return''})()};
})();
