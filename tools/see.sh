# bash tools/see.sh prefix w h "stops" [extra-json]   stops: beat number, optionally +offset in beats (e.g. "0 1 2 2.5")
T=C:/Users/nyx41/AppData/Local/Temp/claude/s/011288651559/scratchpad; J=""; first=1
for s in $4; do
 JS="(async()=>{ if(!window.__b){ window.__b=[...document.querySelectorAll('.beat')]; } const k=$s,i=Math.min(__b.length-1,Math.floor(k+.0001)),f=k-i,b=__b[i],r=b.getBoundingClientRect(); const y=r.top+scrollY+r.height*(.5+f)-innerHeight/2; window.space&&(space.fixed=true); window.scrollTo(0,y); const p=b.closest('.place').dataset.place; for(let n=0;n<120&&window.space&&!(space.ready(p)&&space.shown>=1);n++) await new Promise(r=>setTimeout(r,150)); })()"
 J="$J{\"url\":\"http://127.0.0.1:${PORT:-5192}/?skip\",\"w\":$2,\"h\":$3,\"js\":\"$JS\",\"wait\":${WAIT:-1500},\"out\":\"$T/$1-$s.jpg\"${5:+,$5}},"; done
LIMIT=${LIMIT:-100} node "$(dirname "$0")/shot.mjs" "[${J%,}]"
