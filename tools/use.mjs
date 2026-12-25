// node tools/use.mjs — menu, dots, keyboard, deep link, links (sound: tools/sound.mjs), leaving nothing private or excluded in the page
import { execFile } from 'node:child_process'
const U = `http://127.0.0.1:${process.env.PORT ?? 5192}/?skip`, nap = 'const nap=t=>new Promise(r=>setTimeout(r,t)),on=()=>document.querySelector(".pane.on")?.innerText.trim().split("\\\\n")[0]??"-",out=[];'
const js = `(async()=>{ ${nap.replaceAll('\\\\', '\\')}
 const M=document.querySelector('#menu'),L=document.querySelector('#list'); M.click(); await nap(200); out.push('menu opens '+!L.hidden+', focus inside '+L.contains(document.activeElement)); dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'})); out.push('Escape closes '+L.hidden+', focus back '+(document.activeElement===M));
 for(const a of L.querySelectorAll('li a')){ M.click(); a.click(); await nap(3900); out.push(a.textContent.trim()+' -> '+on()) }
 out.push([...document.querySelectorAll('.pane a')].map(a=>a.getAttribute('href')).join('  ')); const r=await fetch('/Varun_S_Resume.pdf',{method:'HEAD'}); out.push('resume file '+r.status+' '+r.headers.get('content-type'));
 const h=await (await fetch('/')).text(); out.push('excluded names in page: '+(h.match(/shavak|adyar|brahmam|superadmin|alien|ben 10/gi)??'none')); out.push('headings '+[...document.querySelectorAll('h1,h2,h3')].map(x=>x.tagName).join('')); return out.join('\\n') })()`
const deep = `(async()=>{ ${nap.replaceAll('\\\\', '\\')} for(let n=0;n<80&&!(space.ready('hole')&&space.shown>=1);n++) await nap(100); await nap(900); return 'link /#systems opens '+on() })()`
const tab = `(async()=>{ ${nap.replaceAll('\\\\', '\\')} document.querySelector('#menu').focus(); for(let i=0;i<12;i++){ document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true})); await nap(450); const a=document.activeElement; out.push(a.textContent.trim().slice(0,22)+(a.closest('.pane.on')?' (seen)':' (NOT SEEN)')) } return 'Tab: '+out.join(', ') })()`
const one = o => new Promise(ok => execFile('node', ['tools/shot.mjs', JSON.stringify([{ w: 1440, h: 810, until: 'document.readyState==="complete"&&!!window.space', ...o }])], { env: { ...process.env, LIMIT: '58' } }, (e, a, b) => { console.log(a + b); ok() }))
await Promise.all([one({ url: U, js }), one({ url: U + '#systems', js: deep }), one({ url: U + '?t', js: tab })])
