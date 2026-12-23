/* 各种长度、各种键位的输入，量引擎每次要多久，找又慢又长的 */
const fs=require('fs'),path='/home/user/kana-ime/web/';const E=require(path+'engine.js');
const get=async f=>{const t=fs.readFileSync(path+'data/'+f,'utf8');return f.endsWith('.json')?t:t};
const L=process.argv[2];
(async()=>{
  const m0=process.memoryUsage();const t0=performance.now(),st=[];
  await E.boot(get,s=>st.push(s+' '+Math.round(performance.now()-t0)));global.gc&&gc();const m=process.memoryUsage();
  if(L==='mem'){console.log(st.join('  '),'heap',(m.heapUsed-m0.heapUsed)/1e6|0,'rss',m.rss/1e6|0);return}
  const JA='kyouhatotemoiitenkidesuneashitamoharerutoiidesuneissshoniikimashouka'.split('');
  const seeds={ja:['kyouhatotemoiitenkidesuneashitamoharerutoiidesuneisshoniikimashouka','watashihanihongowobenkyoushiteimasuganakanakajouzuninarimasen','きょうはとてもいいてんきですねあしたもはれるといいですねいっしょにいきましょうか','keai','kawaiidesu','aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','nnnnnnnnnnnnnnnnnnnnnnnnnnnn','shishishishishishishishishishi','xxxxxxxxxxxxxxxxxxxxxxxxx','kkkkkkkkkkkkkkkkkkkkkkkkkk','qwertyuiopasdfghjklzxcvbnmqwertyuiopasdfghjklzxcvbnm',"n'n'n'n'n'n'n'n'",'ーーーーーーーーーーー','あああああああああああああああああああ'],
   zh:['jintiantianqizhenhaowomenyiqichuquwanba','woxihuannizhendehenxihuanni','wxhnwxhnwxhnwxhnwxhnwxhn','aaaaaaaaaaaaaaaaaaaaaaa','xianxianxianxianxianxianxian','sssssssssssssssssssss','qwertyuiopasdfghjklzxcvbnmqwertyui',"xi'an'xi'an'xi'an",'ggggggggggggggggggg','zhuangzhuangzhuangzhuang','94264264269426426426942','546842684268426842684268'],
   en:['internationalization','antidisestablishmentarianism','qqqqqqqqqqqqqqqqqqqq','asdfghjklqwertyuiop','iloveyouverymuch','definately','recieve','dontknowwhattodo','supercalifragilisticexpialidocious','aaaaaaaaaaaaaaaaaaaaaaaaaaaa']};
  const o=[];let s=12345;const rnd=n=>(s=(s*1103515245+12345)&0x7fffffff)%n;
  const alpha={ja:'aiueokstnhmyrwgzdbpnfjcqlvx-\''.split(''),zh:'abcdefghijklmnopqrstuwxyz'.split(''),en:'etaoinshrdlucmfwypvbgkjqxz'.split('')}[L];
  for(let i=0;i<60;i++){let t='';for(let k=0;k<8+rnd(34);k++)t+=alpha[rnd(alpha.length)];seeds[L].push(t)}
  const end=performance.now()+45000;let nn=0;
  for(const q of seeds[L]){const cs=[...q];for(const n of new Set([4,8,12,16,20,28,36,48,cs.length])){if(n>cs.length)continue;if(performance.now()>end)break;const r=cs.slice(0,n).join('');const t=performance.now();let e='';try{E.API[L](r,L==='zh'?{m:/^\d/.test(r)?'9':'26'}:undefined)}catch(x){e=' 出错 '+x.message}const d=performance.now()-t;nn++;o.push([d,n,r+e]);if(e)console.log('ERR',r,e)}}
  o.sort((a,b)=>b[0]-a[0]);console.log(L,'共',nn,'次');for(const x of o.slice(0,9))console.log(x[0].toFixed(0)+'ms',x[1],x[2]);
  const by={};for(const [d,n] of o)(by[n]=by[n]||[]).push(d);for(const n of [4,8,12,16,20,28,36,48])if(by[n]){const l=by[n].sort((a,b)=>a-b);console.log('长',n,'中位',l[l.length>>1].toFixed(1),'最慢',l[l.length-1].toFixed(0))}
})();
