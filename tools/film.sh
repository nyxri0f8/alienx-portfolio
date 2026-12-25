# bash tools/film.sh prefix w h "seconds" [extra-json]  — stills from the opening film
T=C:/Users/nyx41/AppData/Local/Temp/claude/s/011288651559/scratchpad; J=""
for s in $4; do
 JS="(async()=>{ for(let n=0;n<250&&!(window.space&&['depart','wormhole','earth'].every(p=>space.ready(p)));n++) await new Promise(r=>setTimeout(r,100)); if(!window.film_) { window.film_=await import('/src/space/opening.js'); space.fixed=true } const S=film_.scene($s), k=Math.min(1,$s/1.6); window.hold_=1; Object.defineProperty(space,'force',{get:()=>S,set(){},configurable:true}); Object.defineProperty(space,'dark',{get:()=>k,set(){},configurable:true}); const t=document.querySelector('.earth'); const see=$s>12&&$s<14.7; new MutationObserver(()=>{}).observe(t,{attributes:true}); t.style.cssText=see?'':'visibility:hidden'; if(see){ t.querySelectorAll('i').forEach(i=>{i.style.opacity=1}) } })()"
 J="$J{\"url\":\"http://127.0.0.1:${PORT:-5192}/\",\"w\":$2,\"h\":$3,\"js\":\"$JS\",\"wait\":${WAIT:-900},\"out\":\"$T/$1-$s.jpg\"${5:+,$5}},"; done
LIMIT=${LIMIT:-58} node "$(dirname "$0")/shot.mjs" "[${J%,}]"
