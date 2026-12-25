# bash tools/four.sh prefix "stops"  — true 4K pictures (1920x1080 at two dots each) at full sharpness
T=C:/Users/nyx41/AppData/Local/Temp/claude/s/011288651559/scratchpad; J=""
for s in $2; do
 JS="(async()=>{ window.space.fixed=true; space.most=8.3e6; space.q=1; space.size(); const B=[...document.querySelectorAll('.beat')],b=B[$s],r=b.getBoundingClientRect(); window.scrollTo(0,r.top+scrollY+r.height/2-innerHeight/2); const p=b.closest('.place').dataset.place; for(let n=0;n<200&&!(space.ready(p)&&space.shown>=1);n++) await new Promise(r=>setTimeout(r,150)); await new Promise(r=>setTimeout(r,1500)); return p+' '+space.W+'x'+space.H })()"
 J="$J{\"url\":\"http://127.0.0.1:${PORT:-5192}/?skip\",\"w\":1920,\"h\":1080,\"dpr\":2,\"until\":\"!!window.space\",\"js\":\"$JS\",\"wait\":1200,\"out\":\"$T/$1-$s.png\"},"; done
LIMIT=${LIMIT:-100} node "$(dirname "$0")/shot.mjs" "[${J%,}]"
