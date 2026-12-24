/* 小安装包里的页面：只有俊达萌。app 端和键盘端都看一遍 */
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../apk.js','utf8').replace('http://127.0.0.1:8123/','http://127.0.0.1:8141/').replace("/home/user/kana-ime/web/index.html",'/tmp/claude-0/s/244031554510/scratchpad/gh/lite/index.html');
const M=new module.constructor(__dirname+'/../apk.js',module);M.filename=__dirname+'/../apk.js';M.paths=module.paths;M._compile(src,M.filename);const A=M.exports;
let bad=0;const T=(n,ok,x)=>{if(!ok)bad++;console.log(ok?'对':'错',n,x===undefined?'':JSON.stringify(x).slice(0,300))};
(async()=>{const x=await A.open({ime:false}),{p}=x;const er=[];p.on('pageerror',e=>er.push(e.message));await p.waitForFunction(()=>Eng.ready('all'),0,{timeout:40000});
await p.evaluate(()=>{const a0=window.Audio;window.__n=0;window.Audio=function(u){__n++;const a=new a0(u);a.muted=true;return a}});
const v=await p.evaluate(async()=>{await Voice.packs('3',[]);const i=(await eng('infos',['猫|ねこ']))[0].id,o={lite:Voice.lite()};for(const k of['3','47','sys']){const m=__n,l=__log.length;await Voice.word(i,'ねこ',k);o[k]=[__n-m,__log.slice(l).filter(z=>z[0]==='speak').length]}const m=__n,l=__log.length;await Voice.sent(i,0,'これは猫です');o.ex=[__n-m,__log.slice(l).filter(z=>z[0]==='speak').length];return o});
T('俊达萌有录音，别的角色换成俊达萌，例句用手机语音',v.lite&&v['3'][0]===1&&v['47'][0]===1&&v.sys[1]===1&&v.ex[1]===1&&v.ex[0]===0,v);
await p.evaluate(()=>{setCfg('voice','47');showTab('me')});await p.waitForTimeout(300);T('我的页写俊达萌',/谁来念单词\s*俊达萌/.test(await p.evaluate(()=>document.querySelector('#p-me').innerText)));
await p.evaluate(()=>ACT.voices());await p.waitForTimeout(500);const t=await p.evaluate(()=>document.body.innerText);T('只列出俊达萌和系统语音',/俊达萌/.test(t)&&!/春日部紬/.test(t)&&/小安装包/.test(t));T('没有报错',!er.length,er);
console.log(bad?'有错 '+bad:'全对');process.exit()})().catch(e=>{console.log('出错',e.message);process.exit()});
