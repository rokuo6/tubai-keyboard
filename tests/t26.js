/* 全查 N2/N1 单词录音：node t26.js 角色 等级 */
const {start}=require('./t.js');const [,,V,L]=process.argv;const P=JSON.parse(require('fs').readFileSync(__dirname+'/plan_check.json'));
(async()=>{const x=await start({skip:1});const {p}=x;await p.waitForSelector('#boot',{state:'detached'});
 const M={};for(const k in P)M[k]=P[k].replace(/['\/、_]/g,'').replace(/[ァィゥェォャュョヮ]/g,'').length;
 const r=await p.evaluate(async([V,L,M])=>{const j=await(await fetch('voice/index.json')).json(),C=new OfflineAudioContext(1,24000,24000),bad=[],q=[];let n=0;
  for(const k in j.p[V]){if(Math.floor(k/1000)!=L)continue;const m=j.p[V][k],b=await(await fetch(`voice/${V}-${k}.mp3`)).arrayBuffer();let o=0;const jobs=[];for(let i=0;i<m.length;i+=2){const id=m[i],s=b.slice(o,o+m[i+1]);o+=m[i+1];jobs.push(C.decodeAudioData(s).then(a=>{n++;const d=a.getChannelData(0);let e=0,v=0;for(let t=0;t<d.length;t+=5){const z=Math.abs(d[t]);if(z>e)e=z;if(z>.01)v++}const u=v*5/24000/M[id];q.push(u);if(e<.05||u<.035||a.duration/M[id]>.6)bad.push([id,M[id],+a.duration.toFixed(2),+e.toFixed(2),+u.toFixed(3)])}).catch(()=>bad.push([id,'解不开'])))}await Promise.all(jobs);if(o!==b.byteLength)bad.push([k,'大小不对'])}
  q.sort((a,b)=>a-b);return{n,bad,q:[q[0],q[q.length>>1],q.at(-1)]}},[V,L,M]);
 console.log(V,'N'+L,r.n,'条，每拍有声秒数 最小/中间/最大',r.q.map(v=>v.toFixed(3)).join(' '),'可疑',r.bad.length,JSON.stringify(r.bad.slice(0,12).map(b=>[...b,P[b[0]]])));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
