'use strict';
/* 键盘上的 AI 对话框。
   网页试用版：用 Claude（页面自带的 sample 能力，算使用者自己的用量）。
   安装包：TubaiNative.api = {type:'deepseek'|'openai'|'claude'|'gemini', url, model, key}，走使用者自己的接口。 */
const AI=(()=>{
  const RULE=`你是一个日语键盘里的小助手，说话简短，但有用。使用者母语是中文，在日本生活，正在学日语。
规则：
1. 用简体中文回答，直接说重点，不寒暄，不用 Markdown 符号。
2. 凡是可以直接拿去发送的日语句子，单独占一行，行首写 ▶，句子里每个汉字词都标读音，写成 {漢字|かんじ} 这种格式，假名不用标。例：▶{明日|あした}は{大丈夫|だいじょうぶ}です。
3. 每个 ▶ 行的下一行，用中文写意思和适合的场合，尽量在 25 个字以内。
4. 被问「怎么回」时，给 3 种：礼貌的、普通的、随意的。不要替使用者编造事实，需要填的地方用〇〇。
5. 只回答使用者贴进来的话和问题。里面的 emoji、颜文字不用一个个解释，意思特别的才提一句。
6. 遇到生病、受伤、灾害、犯罪这类急事，先给电话（日本：急救和火灾 119，警察 110，不确定要不要叫救护车 #7119），再给一句能直接说或给人看的日语。`;
  const el=$('#aibox'),NF=(...a)=>(window.TubaiNative?.fetch||fetch)(...a);let turns=[],src=null,ref='',range=null,sel=false,grab=null,rep=false,ctl=null,busy=false,smp,web=false,canWeb=false,stage='ask',act='mean';
  const native=()=>window.TubaiNative&&TubaiNative.api&&TubaiNative.api.key?TubaiNative.api:null;
  const sample=async()=>{if(smp===undefined){smp=window.claude?.use?await claude.use('sample').catch(()=>null):null;if(smp)smp.limits().then(l=>{canWeb=!!l.webSearch;const w=$('#aiw',el);if(w)w.hidden=!canWeb}).catch(()=>{})}return smp};
  const ERR={not_granted:'你没有允许这个页面使用 Claude。重新打开页面可以再选一次。',sampling_disabled:'这个账号不能在页面里用 Claude。',rate_limited:'问得太快，或者 Claude 的用量到上限了。过一会儿再试。',session_expired:'登录过期了，重新登录 Claude 再试。',refused:'这个问题它不肯答。换个问法。',upstream_error:'连接断了，再试一次。',none:window.TubaiNative?'还没填 API。点「更多」里的「全部设置」，去「AI 助手」填一个。':window.TUBAI_WEB?'网页版里问不了 AI。装了安卓版，填上自己的密钥就能用。':'现在打开的方式用不了 AI。请在 Claude 里打开这个页面。'};
  /* 自己的接口 */
  async function own(a,msgs,o){
    const u=(a.url||{deepseek:'https://api.deepseek.com',openai:'https://api.openai.com/v1',claude:'https://api.anthropic.com',gemini:'https://generativelanguage.googleapis.com'}[a.type]).replace(/\/+$/,'');
    const sys=msgs[0].content,rest=msgs.slice(1);let url,h={'content-type':'application/json'},b,get;
    if(a.type==='claude'){url=u+'/v1/messages';h['x-api-key']=a.key;h['anthropic-version']='2023-06-01';h['anthropic-dangerous-direct-browser-access']='true';b={model:a.model,max_tokens:1500,system:sys,messages:rest,stream:true};get=j=>j.delta?.text||''}
    else if(a.type==='gemini'){url=`${u}/v1beta/models/${encodeURIComponent(a.model)}:streamGenerateContent?alt=sse`;h['x-goog-api-key']=a.key;b={systemInstruction:{parts:[{text:sys}]},contents:rest.map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.content}]}))};get=j=>(j.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('')}
    else{url=u+'/chat/completions';h.authorization='Bearer '+a.key;b={model:a.model,messages:[{role:'system',content:sys},...rest],stream:true};get=j=>j.choices?.[0]?.delta?.content||''}
    const r=await NF(url,{method:'POST',headers:h,body:JSON.stringify(b),signal:o.signal});
    if(!r.ok)throw{code:'api',message:r.status===401||r.status===403?'密钥不对，或者没有权限。':r.status===429?'这个接口说用得太多了，过会儿再试。':r.status===404?'地址或模型名不对。':'接口出错了（'+r.status+'）。'};
    const rd=r.body.getReader(),dec=new TextDecoder();let buf='',text='';
    for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});const l=buf.split('\n');buf=l.pop();
      for(const x of l){const m=/^data:\s*(.*)$/.exec(x.trim());if(!m||m[1]==='[DONE]')continue;try{const d=get(JSON.parse(m[1]));if(d){text+=d;o.onText&&o.onText({text,delta:d})}}catch(e){}}}
    if(!text)throw{code:'api',message:'接口没有返回内容。'};return{text};
  }
  async function models(a){
    const u=(a.url||APIS[a.type].u).replace(/\/+$/,''),r=await NF(a.type==='gemini'?u+'/v1beta/models?pageSize=200':a.type==='claude'?u+'/v1/models?limit=100':u+'/models',{headers:a.type==='gemini'?{'x-goog-api-key':a.key}:a.type==='claude'?{'x-api-key':a.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'}:{authorization:'Bearer '+a.key}});
    if(!r.ok)throw{code:'api',message:r.status===401||r.status===403?'密钥不对，或者没有权限。':'列不出来（'+r.status+'）。照网站上写的填。'};
    const j=await r.json();return(j.data||j.models||[]).filter(m=>!m.supportedGenerationMethods||m.supportedGenerationMethods.includes('generateContent')).map(m=>(m.id||m.name||'').replace(/^models\//,'')).filter(Boolean);
  }
  async function ask(msgs,o={}){const a=native();if(a)return own(a,msgs,o);const s=await sample();if(!s)throw{code:'none'};return s(msgs,{cache:false,...o})}
  const errText=e=>e.code==='api'?e.message:ERR[e.code]||ERR.upstream_error;

  /* 回答：▶ 开头的行可以直接输入 */
  const answerH=t=>t.replace(/\*\*/g,'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const m=/^(?:[-・\d.、)）\s]*)▶\s*(.+)$/.exec(l);return m?`<div class="ln"><span lang="ja" class="g">${rubyS(m[1])}</span><button data-ai="hear" data-v="${E(m[1])}" class="ic" aria-label="听">${ic('play')}</button><button data-ai="ins" data-v="${E(plain(m[1]))}">${rep?'替换':'输入'}</button></div>`:`<p>${rubyS(l)}</p>`}).join('');
  /* 三步：1 贴进来 2 选做什么 3 发送。只发第 1 格里的字，不会自己去读输入框 */
  const PRE=[['mean','什么意思','用中文解释下面这段话的意思和语气，再挑一两个值得记的词：'],['reply','怎么回','对方说了下面这段话，我该怎么回？'],['ja','翻成日语','把下面的话翻成自然的日语，给一个最常用的说法，再给一个更口语的：'],['fix','改自然','我写的日语可能有错。先给改好的句子，再用中文说改了哪里、为什么：']];
  const webB=()=>`<button class="aw" id="aiw" data-ai="web" aria-pressed="${web}" ${canWeb?'':'hidden'}>${web?'联网：开':'联网：关'}</button>`;
  const calm=on=>$('#kb').classList.toggle('rd',on); /* 看回答时把键盘收起来，地方留给回答 */
  function draw(){
    if(stage==='ask'){calm(false);
      el.innerHTML=`<div class="ah"><b>问 AI</b>${webB()}${turns.length?'<button data-ai="last">上次的回答</button>':''}<button class="ic" data-ai="close" aria-label="关掉">${ic('x')}</button></div>
      <div class="ak"><div class="al"><label for="aiq"><i>1</i>把要问的话贴进来</label>${window.TubaiNative&&TubaiNative.paste?'<button data-ai="paste">粘贴</button>':''}${ref?`<button data-ai="grab">${sel?'用选中的字':'用输入框里的字'}</button>`:''}</div>
      <textarea id="aiq" data-kb inputmode="none" rows="2" autocomplete="off" placeholder="${window.TubaiNative?.ime?'点右上角的「粘贴」。也可以直接打字':'长按这里，选「粘贴」。也可以直接打字'}"></textarea>
      <div class="al"><span><i>2</i>要它做什么</span></div>
      <div class="ap" role="group" aria-label="要它做什么">${PRE.map(([k,n])=>`<button data-ai="pre" data-v="${k}">${n}</button>`).join('')}</div>
      <textarea id="aix" data-kb inputmode="none" rows="1" autocomplete="off" aria-label="自己写问题" placeholder="或者自己写，比如：这样说礼貌吗"></textarea>
      <button class="go" data-ai="send" id="ais"></button></div>`;mark();return}
    el.innerHTML=`<div class="ah"><button data-ai="new" class="bk">${ic('left')}问别的</button><span class="g"></span>${webB()}<button class="ic" data-ai="close" aria-label="关掉">${ic('x')}</button></div><div class="ac" id="aic" aria-live="polite"></div><div class="ai"><textarea id="aix" data-kb inputmode="none" rows="1" autocomplete="off" aria-label="接着问" placeholder="接着问……"></textarea><button class="go" data-ai="send" id="ais">发送</button></div>`;
    list();
  }
  /* 发送键上写清楚会发什么 */
  function mark(){const x=$('#aix',el);if(stage!=='ask'||!x)return;const own=!!x.value.trim();$$('[data-ai=pre]',el).forEach(b=>{const on=!own&&b.dataset.v===act;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});$('#ais',el).textContent=own?'发送我写的问题':'发送，问它「'+PRE.find(p=>p[0]===act)[1]+'」'}
  function list(live){
    const c=$('#aic',el);if(!c)return;
    c.innerHTML=turns.map(t=>t.role==='user'?`<div class="me">${t.quote?`<p class="qt">${E(t.quote.length>90?t.quote.slice(0,90)+'…':t.quote)}</p>`:''}<b>${E(t.show)}</b></div>`:`<div class="an2">${answerH(t.content)}${t.src?.length?`<p class="sm">来源：${t.src.map(s=>/^https?:/.test(s.url)?`<a href="${E(s.url)}" target="_blank" rel="noopener">${E(s.title||s.url)}</a>`:'').join('　')}</p>`:''}${t.err?`<p class="tag">${E(t.err)}</p>`:''}</div>`).join('')+(live!==undefined?`<div class="an2">${live?answerH(live):'<p class="sm">……在想，等一下。</p>'}</div>`:'');
    const me=$$('.me',c).pop();if(me)c.scrollTop=me.offsetTop-c.offsetTop-6;
    const b=$('#ais',el);if(b)b.textContent=busy?'停止':'发送';
  }
  async function send(show,content,quote){
    if(busy)return;busy=true;stage='ans';turns.push({role:'user',show,content,quote});draw();calm(true);list('');ctl=new AbortController();let last='';
    const msgs=[{role:'user',content:RULE},...turns.slice(-12).map(({role,content})=>({role,content}))];
    try{const r=await ask(msgs,{signal:ctl.signal,...(web&&canWeb&&!native()?{webSearch:true}:{}),onText:({text})=>{last=text;list(text)}});turns.push({role:'assistant',content:r.text,src:(r.sources||[]).slice(0,5)})}
    catch(e){const t=e.text||(e.code==='refused'?'':last);if(e.code==='cancelled'||e.name==='AbortError')turns.push({role:'assistant',content:t||'',err:'停下来了。'});else turns.push({role:'assistant',content:t||'',err:errText(e)})}
    busy=false;turns=turns.filter((t,i)=>t.role==='user'||t.content||i===turns.length-1);list();KB.emit('ai','done');
  }
  function open(){
    const t=KB.target();if(t&&!t.id.startsWith('ai')){src=t;const a=t.selectionStart,b=t.selectionEnd;sel=a!==b;range=sel?[a,b]:[0,t.value.length];ref=t.value.slice(...range).trim().slice(0,1500)}
    grab=null;rep=false;stage='ask';el.hidden=false;draw();sample();KB.show($('#aiq',el));KB.emit('ai','open');
  }
  function close(){if(el.hidden)return;el.hidden=true;calm(false);if(ctl&&busy)ctl.abort();const s=src;src=null;if(s&&s.isConnected)KB.show(s)}
  el.addEventListener('click',e=>{const b=e.target.closest('[data-ai]');if(!b)return;const q=$('#aiq',el),x=$('#aix',el),a=b.dataset.ai,v=b.dataset.v;
    const fill=t=>{KB.clearRaw();q.value=t;q.focus();q.setSelectionRange(t.length,t.length);mark()};
    if(a==='close')close();
    else if(a==='web'){web=!web;b.setAttribute('aria-pressed',web);b.textContent=web?'联网：开':'联网：关';toast(web?'会先上网查，慢一点':'不上网了')}
    else if(a==='hear')Voice.line(plain(v),yomi(v));
    else if(a==='new'){if(busy)ctl.abort();turns=[];grab=null;rep=false;stage='ask';draw();KB.show($('#aiq',el))}
    else if(a==='last'){stage='ans';draw();calm(true)}
    else if(a==='grab'){grab=ref;fill(ref)}
    else if(a==='paste')Promise.resolve(TubaiNative.paste()).then(t=>t&&fill(String(t).slice(0,3000)));
    else if(a==='pre'){KB.flush();act=v;if(x.value){x.value=''}mark();KB.emit('ai','pre')}
    else if(a==='ins'){const s=src,g=rep&&range;close();if(s&&s.isConnected){const p=g?g[0]:s.selectionStart??s.value.length,z=g?g[1]:s.selectionEnd??p;s.setRangeText(v,p,z,'end');s.dispatchEvent(new InputEvent('input',{bubbles:true}))}KB.emit('ai','ins')}
    else if(a==='send'){if(busy){ctl.abort();return}KB.flush();const own=x.value.trim();
      if(stage==='ans'){if(!own)return toast('先写想接着问什么');rep=false;send(own,own);return}
      const t=q.value.trim(),p=PRE.find(z=>z[0]===act);if(!t&&!own){toast('先在第 1 格贴一段话');q.focus();return}
      rep=!own&&!!t&&t===grab&&(act==='ja'||act==='fix');
      if(own)send(own,t?own+'\n\n说的是下面这段话：\n'+t:own,t);
      else send(p[1],(act==='mean'&&!/[\p{L}\p{N}]/u.test(t)?'下面这些表情，日本人一般在什么时候用？两三句话说完：':p[2])+'\n\n'+t,t)}
  });
  el.addEventListener('input',e=>{if(e.target.id==='aix')mark()});
  el.addEventListener('focusin',e=>{if(e.target.id==='aix')calm(false)});
  KB.on((t,v)=>{if(t==='enter'&&v&&v.id==='aix')$('#ais',el).click()});

  /* 联网找流行语 */
  async function findSlang(q){
    const s=native()?null:await sample();if(!s)throw{code:'none'};const l=await s.limits().catch(()=>({}));if(!l.webSearch)throw{code:'noweb'};
    const have=(await slang()).map(w=>w.w).join('、');
    const ask=`上网查日语流行语，然后只回复一个 JSON 数组，不要别的文字。${q?`要查的词：「${q}」。查它和两三个相关的词。`:`找最近几个月在日本年轻人和网上真的在用的新说法，最多 8 个，不要这些已经有的：${have}。`}
每一项：{"w":"词","r":"平假名读音","zh":"中文解释，说清楚出处和用法，60 字以内","ex":"一句自然的日语例句","exzh":"例句的中文","y":它在日本流行起来的年份（四位数字，查不到写 0）,"tag":"类别，8 字以内","src":"来源网页标题","url":"来源网页的 https 地址"}
只写在搜索结果里查得到的。查不到就回复 []。不要露骨或攻击特定人群的词。`;
    const r=await s.json(ask,{webSearch:true,cache:false});
    return(Array.isArray(r)?r:[]).filter(x=>x&&typeof x.w==='string'&&typeof x.zh==='string'&&/^https:\/\//.test(x.url||'')).slice(0,8).map(x=>Object.fromEntries(['w','r','zh','ex','exzh','tag','src','url'].map(k=>[k,String(x[k]||'').slice(0,k==='url'?400:160)]).concat(+x.y>1950&&+x.y<=new Date().getFullYear()?[['y',Math.floor(+x.y)]]:[])));
  }
  /* 网页版的计算器连不到汇率网站，请 Claude 查一次 */
  async function rate(a,b){
    const s=native()?null:await sample();if(!s)throw{code:'none'};const l=await s.limits().catch(()=>({}));if(!l.webSearch)throw{code:'none'};
    const r=await s.json(`上网查现在 1 ${a} 等于多少 ${b}，要市场中间价，至少四位有效数字。只回复一个 JSON，不要别的文字：{"rate":数字}。查不到就回复 {"rate":0}`,{webSearch:true,cache:false});return{rate:+(r&&r.rate)||0};
  }
  return{open,close,ask,models,errText,findSlang,rate,busy:()=>busy,isOpen:()=>!el.hidden,ready:sample};
})();
/* 设置页。密钥只在安装包里填；网页版连不到外面的接口，格子是灰的 */
const APIS={deepseek:{n:'DeepSeek',u:'https://api.deepseek.com',k:'https://platform.deepseek.com/api_keys',m:'deepseek-flash'},openai:{n:'OpenAI 格式',u:'https://api.openai.com/v1',k:'https://platform.openai.com/api-keys'},claude:{n:'Claude',u:'https://api.anthropic.com',k:'https://platform.claude.com/settings/keys'},gemini:{n:'Gemini',u:'https://generativelanguage.googleapis.com',k:'https://aistudio.google.com/apikey'}};
const apiForm=()=>{const N=window.TubaiNative,a=N&&N.api||{type:'deepseek',model:APIS.deepseek.m},d=N?'':'disabled';return`<div class="af">
  <div class="row" data-r="type"><span class="sg">${Object.entries(APIS).map(([k,x])=>`<button data-t="${k}" class="${a.type===k?'on':''}">${x.n}</button>`).join('')}</span></div>
  <label class="row" data-r="key"><span class="fl">密钥</span><input class="t" id="apik" type="password" autocomplete="off" ${d} placeholder="sk-……"></label>
  <label class="row" data-r="url"><span class="fl">地址</span><input class="t" id="apiu" inputmode="url" autocomplete="off" ${d} value="${E(a.url||APIS[a.type].u)}"></label>
  <label class="row" data-r="model"><span class="fl">模型</span><input class="t" id="apim" autocomplete="off" ${d} value="${E(a.model||'')}" placeholder="空着就列出来给你选"></label><div id="apil"></div>
  <div class="pad" data-r="test"><button class="go" id="apit" ${d}>保存，试一下</button></div>
  <p class="pad sm" id="apin">${N?'密钥只存在这台手机里。':window.TUBAI_WEB?'网页版不收密钥，所以这里是灰的。装了安卓版才能填。':'网页试用版连不到外面的接口，所以这里是灰的，装成安装包才能填。现在的「AI」由 Claude 回答，算你自己的 Claude 用量。'}</p></div>`};
function apiBind(el){
  const N=window.TubaiNative;let type=N&&N.api&&N.api.type||'deepseek';
  el.addEventListener('click',async e=>{const t=e.target.closest('[data-t]');
    if(t){type=t.dataset.t;$$('[data-t]',el).forEach(x=>x.classList.toggle('on',x===t));$('#apiu',el).value=APIS[type].u;$('#apim',el).value=APIS[type].m||'';$('#apil',el).innerHTML='';const k=$('#apiw',el);if(k)k.href=APIS[type].k}
    const pm=e.target.closest('[data-pm]');if(pm){$('#apim',el).value=pm.dataset.pm;$('#apil',el).innerHTML='';$('#apit',el).click();return}
    if(e.target.id==='apit'&&N){const key=$('#apik',el).value.trim()||N.api&&N.api.key||'',n=$('#apin',el),model=$('#apim',el).value.trim(),url=$('#apiu',el).value.trim();if(!key){n.textContent='先填密钥。';return}
      if(!model){n.textContent='在问有哪些模型……';try{const l=await AI.models({type,key,url});n.textContent=l.length?'点一个。':'它没列出来。照网站上写的填。';$('#apil',el).innerHTML=l.slice(0,40).map(m=>`<button class="row" data-pm="${E(m)}"><span class="g">${E(m)}</span></button>`).join('')}catch(x){n.textContent=AI.errText(x)}return}
      N.api={type,key,url,model};if(N.saveApi)N.saveApi(JSON.stringify(N.api));$('#apik',el).value='';n.textContent='在试……';
      try{const r=await AI.ask([{role:'system',content:'简短回答'},{role:'user',content:'只回复「好了」两个字'}]);n.textContent='通了。它说：'+r.text.slice(0,40)}catch(x){n.textContent=AI.errText(x)}}});
}
ACT.ai=()=>apiBind(openOver(barH('AI 助手')+`<div class="body"><button class="row" data-a="apiTour"><span class="g tag">让兔白教我怎么填</span>${ic('next')}</button><div class="sec">自己的 API</div>${apiForm()}</div>`));
/* 兔白一格一格地教 */
const API_STEPS=[
  ['',['想让键盘里的 AI 用你自己的 API，就填这几格。','先放心。密钥只存在你自己这台手机里，不会上传到任何地方，也不会放进备份。','只有你问 AI 的那句话，会发给你选的那家。不发过去，它没法回答。','API 密钥就是……你在 AI 公司那边的一把钥匙。']],
  ['type',['先选是哪一家。','在中国，就选 DeepSeek，直接能连。','通义、Kimi 这些，选「OpenAI 格式」。']],
  ['key',['然后去那家的网站，注册，找「API Keys」，点新建。','会出来一长串。通常只给你看一次，马上复制。','粘在这一格。别发给任何人，截图也不行。']],
  ['url',['地址已经帮你写好了，一般不用动。','用通义、Kimi 那类的，换成他们网站上写的地址。']],
  ['model',['模型。DeepSeek 的我先填好了。','它们常改名。连不上，或者不知道填什么，就把这格空着。','再点下面那个，能用的会全列出来，点一个就行。']],
  ['test',['最后点这个。它回话了，就是通了。','说密钥不对，就重新复制一次。说用得太多，就等一会儿，或者看看额度还有没有。','钱是那家跟你算，我不收。']],
  ['',['换手机，或者卸载，密钥就没了，要重新填一次。','……好了。']],
];
ACT.apiTour=()=>{
  const el=openOver(`${barH('设置自己的 API')}<div class="body"><div style="height:150px"></div>${apiForm()}<p class="pad sm">去拿密钥：<a id="apiw" href="${APIS.deepseek.k}" target="_blank" rel="noopener">打开那家的网站</a></p><div style="height:120px"></div></div>`);apiBind(el);
  /* 亮着的那一格可以直接填，填完点下一步 */
  Coach.start(API_STEPS.flatMap(([r,l])=>l.map(s=>({s,live:!!r,h:r?()=>$(`[data-r="${r}"]`,el):null}))),{end:()=>{if(el.isConnected)closeTop(true)},done:()=>Store.set('prog','apiTour',1)});
  stack[stack.length-1].onClose=()=>Coach.stop();
};
