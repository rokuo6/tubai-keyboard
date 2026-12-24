/* 存档：只写在这台手机里，不上传到任何地方。换手机、卸载就没了，要留就用「备份和恢复」。
   每个分区是 {键:{v,t}}，恢复备份时留时间新的。删掉的记成 v:null。 */
const Store=(()=>{
  const S={},P='tubai.',subs=[],chs=[],last={};let full=false;
  const names=['set','fav','srs','phr','prog','day','memo','hist','raw','rd','slg','uw','sls'];
  for(const n of names){try{S[n]=JSON.parse(last[n]=localStorage.getItem(P+n)||'{}')}catch(e){S[n]={}}}
  /* 另一个页面（键盘和软件、两个标签页）写过的，留时间新的 */
  const fold=(n,t)=>{let o;try{o=JSON.parse(t)}catch(e){return[]}const ch=[];for(const k in o)if(!S[n][k]||S[n][k].t<o[k].t){S[n][k]=o[k];ch.push(k)}return ch};
  const tell=(n,ch)=>{if(ch.length)chs.forEach(f=>f(n,ch))};
  const mark=n=>{try{const c=localStorage.getItem(P+n);if(c&&c!==last[n])tell(n,fold(n,c));localStorage.setItem(P+n,last[n]=JSON.stringify(S[n]))}catch(e){if(!full){full=true;setTimeout(()=>toast('这台手机不让保存，关掉以后记录会丢',4000),500)}}};
  const merge=(n,o)=>{let ch=false;for(const k in o)if(!S[n][k]||S[n][k].t<o[k].t){S[n][k]=o[k];ch=true}if(ch)mark(n)};
  addEventListener('storage',e=>{const n=(e.key||'').slice(P.length);if(e.newValue&&names.includes(n)&&e.key===P+n){last[n]=e.newValue;tell(n,fold(n,e.newValue))}});
  return{
    get:(n,k,d)=>{const x=S[n][k];return x&&x.v!==null?x.v:d},
    set:(n,k,v)=>{S[n][k]={v,t:Date.now()};mark(n)},
    del:(n,k)=>{S[n][k]={v:null,t:Date.now()};mark(n)},
    all:n=>Object.entries(S[n]).filter(([,x])=>x.v!==null).map(([k,x])=>[k,x.v,x.t]),
    clear:n=>{for(const k in S[n])S[n][k]={v:null,t:Date.now()};mark(n)},
    dump:()=>JSON.stringify(S),load:t=>{const o=JSON.parse(t);for(const n of names)if(o[n]&&typeof o[n]==='object')merge(n,o[n]);subs.forEach(f=>f())},
    onSync:f=>subs.push(f),onChange:f=>chs.push(f),
  };
})();
