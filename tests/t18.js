const {start}=require('./t.js');const D=process.argv[2]||'';(async()=>{
 const x=await start({skip:1,dark:!!D,w:360,h:740});const {p,shot}=x;await p.waitForSelector('#boot',{state:'detached'});await p.evaluate(()=>Eng.stage('all'));
 await p.evaluate(()=>{showTab('learn')});await p.waitForTimeout(150);await shot('c9h'+D);await p.evaluate(()=>Tour.start(1));await p.waitForTimeout(700);await shot('c9t'+D);await p.locator('[data-co=x]').tap();
 await p.evaluate(()=>showTab('me'));await p.locator('[data-a=color]').tap();await p.waitForTimeout(200);await shot('c0'+D);
 const cs=await p.evaluate(()=>COLORS.map(c=>c[1]));const bad=[];
 for(const c of cs){await p.locator(`[data-col="${c}"]`).tap();const r=await p.evaluate(()=>{const e=document.querySelector('.sq')||document.querySelector('.over .cs');const g=k=>{e.style.color=`var(--${k})`;const m=getComputedStyle(e).color.match(/\d+/g).slice(0,3).map(Number);return'#'+m.map(x=>x.toString(16).padStart(2,'0')).join('')};const f=(a,b)=>+Hue.ct(g(a),g(b)).toFixed(1);const o={say:f('say','sayt'),go:f('fl','on'),ort:f('ort','bg'),or:f('or','bg'),pale:f('ort','pale'),sub:f('sub','bg')};e.style.color='';return o});console.log(c||'兔白红',JSON.stringify(r));if(r.say<4||r.ort<4.4||r.or<1.8||r.sub<4.4)bad.push(c)}
 console.log('看不清的',bad);
 const b=await p.locator('.sv').boundingBox(),h=await p.locator('.hu').boundingBox();await p.touchscreen.tap(h.x+h.width*.45,h.y+15);await p.touchscreen.tap(b.x+b.width*.8,b.y+30);await p.waitForTimeout(100);await shot('c1'+D);console.log('色盘选的',await p.evaluate(()=>cfg('color')));
 const show=async(c,n)=>{await p.evaluate(c=>{setCfg('color',c);theme();while(stack.length)closeTop(true);showTab('learn')},c);await p.waitForTimeout(150);await shot('c'+n+'h'+D);await p.evaluate(()=>Tour.start(1));await p.waitForTimeout(700);await shot('c'+n+'t'+D);await p.locator('[data-co=x]').tap();await p.waitForTimeout(80)};
 await show('#39c5bb',2);await show('#ffd23f',3);await show('#8457d1',4);
 console.log(x.errs.filter(e=>!/404/.test(e)));await x.b.close()})().catch(e=>{console.error(e);process.exit(1)});
