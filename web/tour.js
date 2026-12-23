'use strict';
/* 兔白的对话框：固定在最上面，只亮要看的地方，其他变暗。
   每一步：s 台词；h 亮哪里（选择器或函数）；type 要打的字母；pick 要点的候选；do 等什么操作；
   live 亮的地方可以直接用；free 不变暗；at:'b' 对话框放下面 */
const Coach=(()=>{
  let on=null,tk=0;
  const D=document.createElement('div');D.id='coach';D.hidden=true;$('#app').append(D);
  D.innerHTML='<i class="sh"></i><i class="sh"></i><i class="sh"></i><i class="sh"></i><i class="cv"></i><i class="ring"></i><div class="say" role="status"><div class="sb"><img src="tubai-face.webp" alt=""><div class="g"><b>兔白</b><p></p><p class="cty" hidden></p></div><button class="x" data-co="x">退出</button></div><div class="sn"><button data-co="p">上一步</button><span></span><button data-co="n">下一步</button></div></div>';
  const [s1,s2,s3,s4]=$$('.sh',D),cv=$('.cv',D),ring=$('.ring',D),say=$('.say',D),P=$('.sb p',D),TY=$('.cty',D);
  const plain=b=>{const c=b.cloneNode(true);c.querySelectorAll('rt,small').forEach(x=>x.remove());return c.textContent};
  const S=()=>on.st[on.i],must=s=>!!(s.do||s.type||s.pick);
  function target(s){
    if(s.type){const r=KB.raw();return s.type.startsWith(r)&&s.type[r.length]?$(`#kb [data-k="c:${s.type[r.length]}"]`):null}
    if(s.pick)return $$('#kb .cand [data-c]').find(b=>plain(b)===s.pick);
    if(typeof s.h==='function')return s.h();return s.h?$(s.h,s.root||document):null;
  }
  const box=(e,q)=>{e.style.cssText=`left:${q[0]}px;top:${q[1]}px;width:${Math.max(0,q[2])}px;height:${Math.max(0,q[3])}px`};
  function place(){
    if(!on)return;const s=S(),A=$('#app').getBoundingClientRect(),W=A.width,H=A.height,e=target(s);let r=null;
    if(s.type){const n=KB.raw();TY.innerHTML=`<u>${E(s.type.startsWith(n)?n:'')}</u>${E(s.type.startsWith(n)?s.type.slice(n.length):s.type)}`}
    if(e&&e.isConnected){
      if(on.e!==e){on.e=e;e.scrollIntoView({inline:'nearest',block:'nearest'})}
      const b=e.getBoundingClientRect(),m=s.type?1:3,l=Math.max(0,b.left-A.left-m),t=Math.max(0,b.top-A.top-m);
      r=[l,t,Math.min(W,b.right-A.left+m)-l,Math.min(H,b.bottom-A.top+m)-t];if(r[2]<4||r[3]<4)r=null;
    }
    /* 要点的东西不见了（比如键盘被收起来），就把这一步重新摆好 */
    if(must(s)&&!r&&!on.lock){if(++on.miss>9){on.miss=0;on.o.setup&&on.o.setup(s)}}else on.miss=0;
    const kb=$('#kb'),bot=s.live&&KB.visible()&&!(e&&kb.contains(e))?kb.getBoundingClientRect().top-A.top:H;
    const q=r||[0,0,0,0],key=q.map(Math.round)+'|'+bot+'|'+say.offsetHeight;
    if(key!==on.key){on.key=key;
      if(r){box(s1,[0,0,W,q[1]]);box(s2,[0,q[1],q[0],q[3]]);box(s3,[q[0]+q[2],q[1],W-q[0]-q[2],q[3]]);box(s4,[0,q[1]+q[3],W,bot-q[1]-q[3]]);box(ring,q);box(cv,q)}
      else{box(s1,[0,0,W,bot]);for(const x of[s2,s3,s4])box(x,[0,0,0,0])}
      ring.hidden=!r;cv.hidden=!r||must(s)||!!s.live;
      const h=say.offsetHeight+10,end=q[1]+q[3];let top=0;
      if(s.at==='b')top=H-h;else if(r&&q[1]<h&&bot-end>=h)top=end+8;
      say.style.top=top+'px';
    }
  }
  /* 字一个个出来；没出来的先占好位置，框不会跳 */
  function type(t){clearInterval(tk);let n=0;const l=[...t];if(matchMedia('(prefers-reduced-motion:reduce)').matches)n=l.length;
    const f=()=>{P.innerHTML=E(l.slice(0,n).join(''))+(n<l.length?`<span style="visibility:hidden">${E(l.slice(n).join(''))}</span>`:'');if(n>=l.length){clearInterval(tk);tk=0}n+=2};f();if(n<=l.length)tk=setInterval(f,36);on.full=()=>{n=l.length;f()}}
  function go(i){
    if(!on||i<0)return;const o=on.o,from=on.i;if(i!==from&&o.leave)o.leave(from,i);
    if(i>=on.st.length){const f=o.done;stop();f&&f();return}
    on.i=i;on.lock=0;on.miss=0;on.e=null;on.key='';const s=S();if(o.setup)o.setup(s);
    D.classList.toggle('free',!!s.free);TY.hidden=!s.type;$('.sn span',D).textContent=o.title?o.title(i):`${i+1} / ${on.st.length}`;
    $('[data-co=p]',D).disabled=!i;$('[data-co=n]',D).textContent=i===on.st.length-1?'完成':'下一步';type(s.s);place();
  }
  const later=ms=>{if(!on||on.lock)return;on.lock=1;const me=on,i=on.i;setTimeout(()=>{if(on===me&&on.i===i)go(i+1)},ms)};
  function start(st,o={}){stop();on={st,o,i:o.i||0,key:'',miss:0};D.hidden=false;on.iv=setInterval(place,110);on.off=KB.on(ev);go(on.i)}
  function stop(){if(!on)return;clearInterval(on.iv);clearInterval(tk);tk=0;on.off();const o=on.o;on=null;D.hidden=true;o.end&&o.end()}
  function ev(t,v){
    if(!on)return;const s=S();
    if(s.type){setTimeout(()=>{if(on&&S()===s&&KB.raw()===s.type)later(260)},0)}
    else if(s.pick){if(t==='commit'&&v.t===s.pick)later(420)}
    else if(s.do&&s.do(t,v))later(s.w||380);
    setTimeout(place,0);setTimeout(place,45);
  }
  D.addEventListener('mousedown',e=>e.preventDefault());
  D.addEventListener('click',e=>{
    if(!on)return;const b=e.target.closest('[data-co]'),a=b&&b.dataset.co;
    if(a==='x'){const q=on.o.quit;stop();q&&q();return}if(a==='p')return go(on.i-1);if(a==='n')return go(on.i+1);
    if(tk)return on.full();
    if(!must(S()))return go(on.i+1);
    /* 这一步要动手：点到暗的地方，就让亮框跳一下 */
    ring.classList.remove('nud');void ring.offsetWidth;ring.classList.add('nud');
  });
  addEventListener('resize',()=>{if(on){on.key='';place()}});
  return{start,stop,on:()=>!!on,step:()=>on&&S(),next:()=>on&&go(on.i+1)};
})();

/* 兔白的键盘教程，和第一次打开时的开场 */
const Tour=(()=>{
  const T=(s,type,o={})=>({s,type,...o}),C=(s,raw,pick,o={})=>({s,raw,pick,...o}),I=(s,h,o={})=>({s,h,...o}),A=(s,h,f,o={})=>({s,h,do:f,...o});
  const pn=v=>(t,x)=>t==='panel'&&x===v,DEMO='明日の授業は何時から始まりますか？';
  const back='#kb [data-k="p:"]';
  const CH=[
    ['认识键盘','0',[I('先说最要紧的。你打的字、收藏、学习记录，全都只在这台手机里，不会上传到任何地方。',0,{pv:1}),I('API 密钥也一样，我也看不到。只有你问 AI 的那句话，会发给回答你的那家。',0,{pv:1}),I('所以换手机，或者卸载，就没了。想留着，就去「我的」点「备份和恢复」。',0,{pv:1}),I('我来教你用这个键盘。点哪里都能继续，也可以按下面的「下一步」。'),I('这一条写着词的意思。右边能听发音、收藏、去学习。','#kb .strip'),I('这一条平时是工具。一打字，就变成候选词。','#kb .top1'),I('下面和普通键盘一样，用罗马字打。','#kb .keys')]],
    ['打第一个词','1',[T('打一只猫。按亮起来的键。','neko'),C('汉字头上的小字，就是它的读音。点「猫」。','neko','猫'),I('ねこ，猫。……兔子也有词，叫うさぎ。','#kb .strip')]],
    ['小假名','2',[I('小小的「っ」「ゃ」，以前习惯怎么打，在这里照样能打。'),I('不过有更省事的办法，试一次。'),T('促音，就把后面的辅音多打一次。','gakkou'),C('点「学校」。','gakkou','学校'),T('少打一个 k 也没关系。','gakou'),C('还是有「学校」。下面带虚线的，就是我帮你补好的。点它。','gakou','学校'),T('单独要一个小假名，先打大的。','ya'),A('再按「小」。','#kb [data-k="sm"]',(t,v)=>t==='raw'&&v==='ゃ',{raw:'ya'}),I('变小了。浊音、半浊音，也按这个键变。','#kb [data-k="sm"]')]],
    ['不会读的汉字','3',[I('这里最重要。看到「可愛い」不会读，……那就打中文。'),T('可爱是 keai，后面的 い 是 i，连着打。','keaii'),C('上面标着「かわい」。原来是这么读的。点它。','keaii','可愛い'),I('你是用中文打的，所以记成「不会读」。之后复习，会考你怎么拼。','#kb .strip'),I('背词时答对了，只算「存疑」。哪天不靠中文，自己打出 kawaii，才算会了。'),T('再来一个，学生。','xuesheng'),C('点「学生」。','xuesheng','学生')]],
    ['释义条','4',[A('按喇叭，听这个词怎么念。','#kb [data-p="hear"]',t=>t==='hear',{w:900}),A('点「学习」，去看这个词。','#kb [data-p="study"]',t=>t==='study',{w:260}),A('这里有变形、例句、记忆方法和练习。看完了，按左上角回去。',()=>{const o=$$('.over').pop();return o&&$('.back',o)},t=>t==='back',{over:1,free:1,at:'b',w:120}),I('念单词的人可以换。俊达萌、小护士……在「我的」里选。')]],
    ['长按收藏','5',[T('想留着的词，长按就能收藏。先打「星」。','hoshi'),A('按住「星」不放，再点「收藏」。',()=>$('#kb .menu [data-m="fav"]')||$$('#kb .cand [data-c]').find(b=>/^星/.test(b.textContent)),t=>t==='fav',{raw:'hoshi',star:1}),I('收好了。在「更多」的收藏夹里，随时能练。')]],
    ['中文和英文','6',[A('右下角这个键换语言。点一次，换成中文。','#kb [data-k="lang"]',(t,v)=>t==='lang'&&v==='zh'),T('现在是普通的中文键盘。打「明天」。','mingtian',{lang:'zh'}),A('这里写着日语怎么说。点「输入」，直接换成日语。','#kb [data-p="inja"]',t=>t==='inja',{lang:'zh',raw:'mingtian'}),T('打中文不用打全。「我喜欢你」，只打首字母试试。','wxhn',{lang:'zh'}),C('出来了。点它。','wxhn','我喜欢你',{lang:'zh'}),T('按到旁边的键也不要紧。故意打错一个，看我猜不猜得到。','nihso',{lang:'zh'}),I('上面这一排是读音。猜得不对，就在这里点一个。','#kb .rds',{lang:'zh',raw:'nihso'}),C('这次猜对了。点「你好」。','nihso','你好',{lang:'zh'}),A('再点一次这个键，换成英文。','#kb [data-k="lang"]',(t,v)=>t==='lang'&&v==='en',{lang:'zh'}),T('故意拼错一个词。','recieve',{lang:'en'}),C('第一个永远是你自己打的，拼错的地方标红。后面是我猜的。点「receive」。','recieve','receive',{lang:'en'}),I('平时这样改过的词，会记成「不会拼」，之后考你。考的时候只能自己拼。','#kb .strip',{lang:'en'}),A('再点一次，回到日语。','#kb [data-k="lang"]',(t,v)=>t==='lang'&&v==='ja',{lang:'en'}),I('按住这个键不放，滑到哪个，松手就换成哪个。最右边是手写，中文、日语、英文都能写。','#kb [data-k="lang"]')]],
    ['表情和颜文字','7',[A('这个是表情。','#kb [data-k="p:emoji"]',pn('emoji')),A('最后一栏是颜文字。点它。','#kb .tabs [data-v="10"]',(t,v)=>t==='et'&&v===10,{panel:'emoji'}),A('随便点一个。','#kb .body1 .panel',t=>t==='emo',{panel:'kao'}),A('按「返回」，回到键盘。',back,pn(''),{panel:'kao'})]],
    ['剪贴板','clip',[A('复制过的话在这里。点「剪贴板」。','#kb .tool [data-v="clip"]',pn('clip')),A('点整条，就整条打出来。只要其中几个词，点「选词」。','#kb [data-p="pickw"]',pn('words'),{panel:'clip'}),A('按住一个词，滑到哪，就选到哪。','#kb .chips',(t,v)=>t==='sel'&&v>1,{panel:'words',w:700}),A('点「输入」，只打出选中的那几个词。','#kb [data-k="wi"]',(t,v)=>t==='ins',{panel:'words',sel:1}),I('不认识的词，点一下，上面就有意思和读音。','#kb .strip',{panel:'words',sel:1})]],
    ['问 AI','8',[A('最右边的「AI」，点它。','#kb [data-p="ai"]',t=>t==='ai'),I('第 1 格，把看不懂的话贴进去。长按就能粘贴。','#aiq',{ai:1}),I('第 2 格，选要它做什么。想问别的，就自己写。','#aibox .ap',{ai:1}),I('最后按「发送」。它只看你贴进去的字，不会自己去读输入框。','#ais',{ai:1}),I('想用自己的 API，去「我的」里的「AI 助手」。我一格一格教你填。')]],
    ['常用语','9',[A('地址这种东西，不用每次都打。点「常用语」。','#kb .tool [data-v="phr"]',pn('phr')),I('点「新建」就能存。还能设缩写，比如打 dz，就出来整段地址。','#kb [data-p="newphr"]',{panel:'phr'}),I('存了地址以后，填表只要其中一段的话，长按那一条，或者点「选词」，就能只挑邮编、门牌号这种一小段。','#kb [data-p="newphr"]',{panel:'phr'}),A('按「返回」。',back,pn(''),{panel:'phr'})]],
    ['更多','10',[A('其他的都在「更多」里。点它。','#kb .tool [data-v="more"]',pn('more')),I('分了几类，键盘、打字用的、学日语的、设置。最上面是流行语，旁边能搜。','#kb .body1 .panel',{panel:'more'}),A('这里面有计算器。点它。','#kb .panel [data-v="calc"]',pn('calc'),{panel:'more'}),I('算出来的结果和过程，点一下就打进输入框。长按是复制。','#kb .cq',{panel:'calc'}),I('这一行换汇率。和朋友分钱，日元是多少人民币，直接看得到。','#kb .cq.fx',{panel:'calc'}),I('中文想用九键、五笔，日语想用九宫格，在这里换。','#kb .panel [data-v="lay"]',{panel:'more'}),I('改按键高度、换工具栏，点这个「编辑」。','#kb .panel [data-v="edit"]',{panel:'more'}),I('还有一个。按住空格左右滑，可以移动光标。','#kb [data-k="sp"]'),I('……教完了。每天来一下就好。')]],
  ];
  const FL=CH.flatMap(([n,id,l],c)=>l.map((s,k)=>({...s,c,k,m:l.length})));
  let keep=null;
  /* 每一步都先把键盘摆成该有的样子，所以上一步、下一步、从中间开始都不会乱 */
  function setup(s){
    if(!s.over)while(stack.length)closeTop(true);if(s.over){if(!stack.length)openWord('学生|がくせい');return}
    if(tab!=='type')showTab('type');const n=$('#note');
    if(s.ai){if($('#aibox').hidden){KB.show(n);AI.open()}return}
    AI.close();if(KB.target()!==n)KB.show(n);
    const L=s.lang||'ja';if(KB.lang()!==L)KB.setLang(L);
    const w=s.panel||'';if(KB.panel()!==w)w==='words'?KB.openWords(DEMO):KB.openPanel(w);
    if(s.sel)KB.selWords(0,2);
    const r=s.raw||'';if(KB.raw()!==r)KB.setRaw(r);
    if(s.star&&keep){const f=Store.all('fav').find(x=>x[1].w==='星');if(f){keep.fav=f;Store.del('fav',f[0])}}
  }
  function start(c,skip){
    Coach.stop();while(stack.length)closeTop(true);showTab('type');const n=$('#note');
    keep={v:n.value,lang:cfg('lang')};Object.assign(CFGX,{lja:'26',lzh:'26',len:'26',hw:false,strip:true,furi:true,tools:DEF.tools});KB.show(n);KB.setRaw('');KB.refresh();KB.demo(DEMO);
    if(n.value&&!n.value.endsWith('\n'))n.setRangeText('\n',n.value.length,n.value.length,'end');
    Coach.start(FL,{i:FL.findIndex(s=>s.c===c&&!(skip&&s.pv)),setup,title:i=>`${CH[FL[i].c][0]}　${FL[i].k+1} / ${FL[i].m}`,
      leave:(a,b)=>{if(b>a&&(!FL[b]||FL[b].c!==FL[a].c))Store.set('prog','t:'+CH[FL[a].c][1],1)},
      end:()=>{for(const k in CFGX)delete CFGX[k];KB.demo('');AI.close();KB.setRaw('');if(keep.fav&&!Store.get('fav',keep.fav[0]))Store.set('fav',keep.fav[0],keep.fav[1]);
        /* 教程里打的字不留下，原来写的还在 */
        n.value=keep.v;n.dispatchEvent(new InputEvent('input',{bubbles:true}));if(KB.lang()!==keep.lang)KB.setLang(keep.lang);if(KB.panel())KB.openPanel('');KB.refresh();keep=null},
      quit:()=>{while(stack.length)closeTop(true);toast('想再看的话，点右上角的「教程」')},
      done:()=>{Store.set('prog','tour',1);showTab('learn')}});
  }
  ACT.tourMenu=()=>{const el=openOver(barH('兔白的键盘教程')+`<div class="body"><button class="row" data-c0="0"><span class="g now">从头开始</span></button>${CH.map((c,i)=>`<button class="row" data-c0="${i}"><span class="g">${c[0]}</span>${Store.get('prog','t:'+c[1])?ic('ok'):''}</button>`).join('')}<button class="row" data-a="apiTour"><span class="g">设置自己的 API</span>${Store.get('prog','apiTour')?ic('ok'):''}</button></div>`);el.onclick=e=>{const b=e.target.closest('[data-c0]');if(b)start(+b.dataset.c0)}};

  /* ---------- 开场 ---------- */
  /* 把记住的打字习惯交给引擎 */
  const feedEngine=()=>{eng('hist',Store.all('hist').map(x=>[x[0],x[1]]));eng('raws',Store.all('raw').filter(x=>x[1]&&x[1].t).map(x=>[x[0],x[1].t,x[1].s]));eng('uws',Store.all('uw').map(x=>[x[0],x[1]]));eng('fuzzy',{on:cfg('fuzzy')})};
  Eng.again(feedEngine);
  function boot(){
    const bar=$('#bootbar'),pct=$('#bootpct'),B=$('#boot'),fresh=!Store.get('prog','hello');
    /* 第一次打开算教程的一部分，兔白在；之后只有一条进度 */
    if(fresh){B.classList.add('meet');B.insertAdjacentHTML('afterbegin','<img src="tubai.webp" alt="兔白">');$('.bobox',B).insertAdjacentHTML('afterbegin','<b>兔白</b>');$('#bootmsg').textContent='……等一下。我在搬词典。'}
    Eng.onLoad(f=>{if(f<0){$('#bootmsg').textContent='词典没有载入成功。检查一下网络，再打开一次。';return}const x=Math.min(1,f/.41);bar.style.width=x*100+'%';pct.textContent='正在载入 '+Math.round(x*100)+'%'});
    Eng.stage('mix').then(async()=>{
      feedEngine();
      if(cfg('emo'))setTimeout(()=>KB.loadEmo(),1500);
      const h=location.hash.slice(1);PAGE.type();
      if(!fresh){B.remove();showTab(TABS.includes(h)&&!NV?h:'learn');if(NV)NV.ready();return}
      const box=$('.bobox',B);box.className='bobox';box.innerHTML='<div class="dlg" style="padding:0;border:0"><b>兔白</b><p></p><span class="nx"></span></div><div class="opts" hidden></div>';
      const d=$('.dlg',box),op=$('.opts',box),ask=(l,o)=>new Promise(r=>{op.hidden=true;const t=talk(d,l,{scene:$('img',B),onShown:()=>{op.innerHTML=o.map((x,i)=>`<button data-i="${i}">${x}</button>`).join('');op.hidden=false}});op.onclick=e=>{const b=e.target.closest('[data-i]');if(b){t.end();r(+b.dataset.i)}}});
      await ask(['……你来了。','我是兔白。从今天起，负责盯着你学日语。'],['请多关照']);
      await ask(['先说一件要紧的事。','你打的字、收藏、学习记录，还有 AI 的密钥，全都只存在你自己这台手机里。不会上传到网上，我也看不到。','只有你问 AI 的那句话，要发给那家 AI，它才能回答。','所以换手机，或者卸载，就都没了。想留着，去「我的」点「备份和恢复」。'],['知道了']);
      const b=await ask(['日语学到哪里了？'],['刚开始，从 N5','N5 差不多了，学 N4','N3','N2','N1']);setCfg('book',5-b);setCfg('bookja',5-b);
      if(NV){Store.set('prog','hello',1);if(NV.state()<2){B.remove();showTab('learn');NV.ready();ACT.setup();return}}
      const g=await ask(['知道了。先做什么？'],['教我用这个键盘','直接开始背词','我自己逛逛']);
      Store.set('prog','hello',1);B.remove();showTab('learn');if(NV)NV.ready();if(g===0)start(0,1);else if(g===1)Lesson.lesson(0);
    });
  }
  /* ---------- 把键盘装进手机 ----------
     安卓规定要自己动手点两下：先允许，再换过来 */
  const SAY=[['先把键盘装进手机。手机规定，这两步得你自己点。','点第一个，在列表里找到「兔白日语键盘」，打开它。','手机会吓唬你，说输入法可能收集你打的字。装哪个输入法它都这么说。我不会往外传。'],['第一步好了。','再点第二个，选「兔白日语键盘」。以后在哪里打字，都是我了。'],['……装好了。','在别的 App 里点一下输入框，我就会出来。']];
  ACT.setup=()=>{
    const el=openOver(barH('把键盘装进手机')+`${sceneH(190)}<div class="dlg"><b>兔白</b><p></p><span class="nx"></span></div><div class="body"></div>`);let was=-1,tk=null;
    const draw=()=>{const s=NV.state();if(s!==was){was=s;if(tk)tk.end();tk=talk($('.dlg',el),SAY[s],{scene:$('.scene',el)})}
      $('.body',el).innerHTML=`<button class="row" data-s="1"><span class="g${s===0?' now':''}"><b>1</b>　打开「兔白日语键盘」</span>${s>0?ic('ok'):ic('next')}</button><button class="row" data-s="2" ${s===0?'disabled style="opacity:.4"':''}><span class="g${s===1?' now':''}"><b>2</b>　换成它</span>${s>1?ic('ok'):ic('next')}</button>${s>1?'<div class="pad"><button class="go" data-s="3">教我用这个键盘</button></div>':''}<p class="pad sm">想换回原来的键盘，点「更多」里的「换输入法」。</p>`};
    el.addEventListener('click',e=>{const s=e.target.closest('[data-s]')?.dataset.s;if(s==='1')NV.host.imeSettings();if(s==='2')NV.host.picker();if(s==='3'){closeTop(true);start(0,1)}});
    const re=()=>{if(el.isConnected)draw()};document.addEventListener('tubai:resume',re);const iv=setInterval(()=>{if(el.isConnected&&NV.state()!==was)draw()},700);
    stack[stack.length-1].onClose=()=>{document.removeEventListener('tubai:resume',re);clearInterval(iv);if(tk)tk.end();if(tab==='me')mePage()};draw();
  };
  return{start,stop:Coach.stop,boot,feedEngine};
})();
/* 从单词页回到键盘时告诉教程 */
{const old=closeTop;closeTop=function(f){const n=stack.length;old(f);if(stack.length<n)KB.emit('back')}}
Store.onSync(()=>{theme();if(!stack.length&&tab!=='type'&&!$('#boot'))showTab(tab,true)});
window.claude?.hot?.snapshot?.(()=>({tab,d:$('#note')?.value||''}));
if(typeof IME!=='undefined'&&IME)IME.boot();else Tour.boot();
