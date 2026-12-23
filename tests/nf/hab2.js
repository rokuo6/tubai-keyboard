/* 日语短语：没按错的时候，第一个有没有被改；按错一个的时候改对多少。参数 JALOW */
const {E,up}=require('./z.js');up().then(()=>{const W=E.D.deck.filter((d,i)=>d.lv>=3&&/^[ぁ-んー]+$/.test(d.r)),P=['は','が','を','に','で','と','も','の','です','だよ','じゃない','はいい','がすき','にいく','をください','ですか','でした','がいた','って','から'];const r=s=>E.howToType(s).map(x=>x.t).join('');let n=0,b=0;const x=[];const end=Date.now()+40000;
 const NB={q:'w',w:'e',e:'r',r:'t',t:'y',y:'u',u:'i',i:'o',o:'p',p:'o',a:'s',s:'d',d:'f',f:'g',g:'h',h:'j',j:'k',k:'l',l:'k',z:'x',x:'c',c:'v',v:'b',b:'n',n:'m',m:'n'};let e=0,h=0,h4=0;
 for(let i=0;Date.now()<end&&i<9000;i++){const s=r(W[i*37%W.length].r+P[i%P.length]);const o=E.jaConvert(s).c[0].t,y=E.API.ja(s,{});n++;if(y.c[0].t!==o){b++;if(x.length<12)x.push(s+':'+o+'→'+y.c[0].t)}
  if(i%4===0){const k=i%s.length,t=s.slice(0,k)+NB[s[k]]+s.slice(k+1);if(!NB[s[k]])continue;const z=E.API.ja(t,{});e++;const j=z.c.findIndex(c=>c.t===o);if(!j)h++;if(j>=0&&j<4)h4++}}
 console.log('没按错',n,'被改',b,x.join(' '),'| 按错一个',e,'第一个对',(100*h/e).toFixed(1)+'%','前四',(100*h4/e).toFixed(1)+'%')});
