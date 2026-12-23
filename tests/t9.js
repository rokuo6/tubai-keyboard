/* 录音：词、例句、五十音、流行语；离线下载；换角色 */
const {start}=require('./t.js');(async()=>{const x=await start({skip:1});const {p,shot}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 console.log(await p.evaluate(async()=>{const d=await eng('detail','食べる|たべる');const out=[];const OA=window.Audio;let n=0;window.Audio=function(u){n++;const a=new OA(u);a.volume=0;return a};
  let spoke=0;speechSynthesis.speak=()=>{spoke++};
  for(const v of ['3','47','16','8'])out.push([v,Voice.has(v,d.id),await Voice.word(d.id,'たべる',v),n,spoke]);
  out.push(['ex',await Voice.sent(d.id,0,'x'),n,spoke]);out.push(['あ',await Voice.line('あ','あ'),n,spoke]);out.push(['slang',await Voice.line('スタダ顔','すただがお'),n,spoke]);
  const ids=[];for(const k of (await keysOf(5)))ids.push((await eng('detail',k)).id);const l=await Voice.packs('3',ids);out.push(['N5包',l.length,Voice.size(l)/1e6]);await Voice.download(l,()=>{});out.push(['已存',await Voice.saved(l)]);return JSON.stringify(out)}));
 await p.evaluate(()=>openWord('食べる|たべる'));await p.waitForTimeout(500);await shot('93v');await p.evaluate(()=>closeTop(true));await p.evaluate(()=>openBooks());await p.waitForTimeout(900);await shot('94b');await p.evaluate(()=>closeTop(true));await p.evaluate(()=>{const b=document.querySelector('[data-a=voice]');});
 console.log(x.errs);await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
