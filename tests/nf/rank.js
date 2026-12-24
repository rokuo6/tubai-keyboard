/* 量：一个词打全拼、打首字母，分别排第几。用法 rank.js 词表 [web 目录] [list] */
const fs=require('fs'),cp=require('child_process');const W=(process.argv[3]||'/home/user/kana-ime/web')+'/';const E=require(W+'engine.js');
const ws=[...new Set(fs.readFileSync(process.argv[2],'utf8').split('\n').filter(l=>l&&l[0]!=='#').flatMap(l=>l.replace(/^[A-D] /,'').split(/\s+/)).filter(x=>/^[\u4e00-\u9fff]+$/.test(x)))];
const py=JSON.parse(cp.execFileSync('python3',['-c',"import sys,json;from pypinyin import lazy_pinyin;print(json.dumps([[y.replace('ü','v') for y in lazy_pinyin(w,v_to_u=False)] for w in json.load(sys.stdin)]))"],{input:JSON.stringify(ws)}));
(async()=>{await E.boot(async f=>fs.readFileSync(W+'data/'+f,'utf8'),()=>{});const b=[0,0,0,0,0],h=[0,0,0,0,0],bad=[],bh=[];const at=r=>r<0?4:r<1?0:r<5?1:r<12?2:3;
 ws.forEach((w,i)=>{const f=py[i].join(''),r=E.API.zh(f,{noslip:1}).c.findIndex(c=>c.t===w);b[at(r)]++;if(r<0||r>4)bad.push(w+(r<0?'✗':r+1));if(w.length>1){const s=py[i].map(y=>y[0]).join(''),q=E.API.zh(s,{noslip:1}).c.findIndex(c=>c.t===w);h[at(q)]++;if(q<0||q>11)bh.push(w+(q<0?'✗':q+1))}});
 console.log('词',ws.length,'全拼 第1/前5/前12/更后/没有',b.join(' '),'| 首字母',h.join(' '));if(process.argv[4])console.log(bad.join(' '));if(process.argv[4]==='h')console.log('首字母',bh.join(' '))})();
