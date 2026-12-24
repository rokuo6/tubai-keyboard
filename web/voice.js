/* 发音：角色录音包 → 系统日语语音 → Claude 语音 */
const VOICES=[{id:'3',n:'俊达萌',j:'ずんだもん',c:'VOICEVOX:ずんだもん',d:'毛豆精灵，声音很有精神'},{id:'47',n:'小护士',j:'ナースロボ＿タイプＴ',c:'VOICEVOX:ナースロボ＿タイプＴ',d:'护士机器人，温柔平静'},{id:'16',n:'九州空',j:'九州そら',c:'VOICEVOX:九州そら',d:'成熟稳重，咬字最清楚'},{id:'8',n:'春日部紬',j:'春日部つむぎ',c:'VOICEVOX:春日部つむぎ',d:'元气高中生'},{id:'sys',n:'系统语音',j:'手机自带',c:'',d:'什么词都能念，但要看手机有没有日语语音'}];
const Voice=(()=>{
  let IX=null,cur=null,tts;const mem=new Map();
  const ready=fetch('voice/index.json').then(r=>r.json()).then(j=>{const o={size:j.size,lv:j.lv,h:j.h||{},lite:!!j.lite};for(const v in j.p){const at={};for(const k in j.p[v]){const m=j.p[v][k];let b=0;for(let i=0;i<m.length;i+=2){at[m[i]]=[k,b,m[i+1]];b+=m[i+1]}}o[v]={at}}return IX=o}).catch(()=>IX={});
  const idb=new Promise(res=>{try{const r=indexedDB.open('tubai-voice',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>res(null)}catch(e){res(null)}});
  const rd=(m,f)=>idb.then(d=>d?new Promise(res=>{const q=f(d.transaction('p',m).objectStore('p'));q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)}):null).catch(()=>null);
  const ck=n=>n+'@'+((IX&&IX.h||{})[n]||0);
  /* 录音换过以后，手机里存的旧包自动删掉 */
  ready.then(async()=>{if(!IX.size)return;const ok=new Set(Object.keys(IX.size).map(ck));for(const k of await rd('readonly',s=>s.getAllKeys())||[])if(!ok.has(k))await rd('readwrite',s=>s.delete(k))});
  const pack=async(n,keep)=>{
    if(mem.has(n))return mem.get(n);
    let b=await rd('readonly',s=>s.get(ck(n)));
    if(!b){const r=await fetch('voice/'+n+'.mp3');if(!r.ok)throw 0;b=await r.arrayBuffer();if(keep)await rd('readwrite',s=>s.put(b,ck(n)))}
    mem.set(n,b);if(mem.size>14)mem.delete(mem.keys().next().value);return b;
  };
  const slot=(v,id)=>{const x=IX&&IX[v];if(!x)return null;const p=x.at[id];return p?{n:v+'-'+p[0],o:p[1],l:p[2]}:null};
  const stop=()=>{if(window.TubaiNative)TubaiNative.hush();if(cur){cur.pause();cur=null}try{speechSynthesis.cancel()}catch(e){}};
  /* 连着点几个的时候只放最后一个，前面被打断的不算失败，不然会换系统语音再念一遍 */
  let no=0;const play=async s=>{const n=++no,b=await pack(s.n);if(n!==no)return;stop();const u=URL.createObjectURL(new Blob([new Uint8Array(b,s.o,s.l)],{type:'audio/mpeg'})),a=cur=new Audio(u);setTimeout(()=>URL.revokeObjectURL(u),3e4);try{await a.play()}catch(e){if(cur===a)throw e}};
  const NV=window.TubaiNative;
  const sys=(t,L='ja')=>NV?(stop(),NV.speak(t,L)):new Promise((res,rej)=>{
    if(!('speechSynthesis' in window))return rej();
    const go=()=>{const vs=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith(L)).sort((a,b)=>/en.us/i.test(b.lang)-/en.us/i.test(a.lang));if(!vs.length)return rej();const u=new SpeechSynthesisUtterance(t);u.lang=L==='en'?'en-US':'ja-JP';u.voice=vs[0];u.rate=.9;u.onend=res;u.onerror=rej;stop();speechSynthesis.speak(u);setTimeout(()=>{if(!speechSynthesis.speaking&&!speechSynthesis.pending)rej()},700)};
    if(speechSynthesis.getVoices().length)go();else setTimeout(go,350);
  });
  const claudeTts=async t=>{if(tts===undefined)tts=window.claude?.use?await claude.use('tts').catch(()=>null):null;if(!tts)throw 0;stop();await tts.speak(t,{rate:.9})};
  const text=async(t,L)=>{try{await sys(t,L)}catch(e){await claudeTts(t)}};
  return{
    /* id：词条编号；t：没有录音时念的文字 */
    async word(id,t,v){v=v||Store.get('set','voice','3');await ready;if(IX.lite&&v!=='sys'&&!IX[v])v='3';const s=v!=='sys'&&id>=0?slot(v,id):null;
      try{if(s)await play(s);else await text(t);return true}catch(e){try{if(s)await text(t);else throw e;return true}catch(e2){return false}}},
    async sent(id,n,t){await ready;const s=slot('ex',id+'.'+n);try{if(s)await play(s);else await text(t);return true}catch(e){return false}},
    /* 英语没有录音，用手机自带的英语语音 */
    async en(t){no++;try{await text(t,'en');return true}catch(e){return false}},
    async hasEn(){if(NV)return NV.hasVoice('en').catch(()=>false);const L=()=>'speechSynthesis'in window?speechSynthesis.getVoices():[];if(!L().length)await new Promise(r=>setTimeout(r,350));if(L().some(v=>/^en/i.test(v.lang)))return true;if(tts===undefined)tts=window.claude?.use?await claude.use('tts').catch(()=>null):null;return!!tts},
    /* 有录音就放录音的任意文字（假名、流行语、语法例句） */
    async line(t,r){await ready;const v=Store.get('set','voice','3'),s=slot(v,'t:'+t)||(v==='sys'?null:slot('3','t:'+t));try{if(s)await play(s);else await text(r||t);return true}catch(e){toast('这台手机没有日语语音');return false}},
    has:(v,id)=>!!slot(v,id),lite:()=>!!(IX&&IX.lite),stop:()=>{no++;stop()},levels:v=>(IX&&IX.lv&&IX.lv[v]||[]).map(l=>'N'+l).join('、'),
    async packs(v,ids){await ready;const o=new Set();for(const i of ids){const s=slot(v,i);if(s)o.add(s.n);for(const n of[0,1]){const e=slot('ex',i+'.'+n);if(e)o.add(e.n)}}return[...o]},
    size:l=>l.reduce((a,n)=>a+((IX.size||{})[n]||0),0),
    async saved(l){const k=new Set(await rd('readonly',s=>s.getAllKeys())||[]);return l.filter(n=>k.has(ck(n))).length},
    async download(l,cb){let i=0;for(const n of l){await pack(n,true);const h=await rd('readonly',s=>s.count(ck(n)));if(!h)await rd('readwrite',s=>s.put(mem.get(n),ck(n)));cb(++i/l.length)}},
    async drop(l){for(const n of l)await rd('readwrite',s=>s.delete(ck(n)))},
  };
})();
