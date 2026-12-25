# bash tools/bake.sh "name name" scale
J=""; for n in $1; do J="$J{\"url\":\"http://127.0.0.1:5192/bake.html\",\"w\":300,\"h\":200,\"until\":\"window.ok\",\"js\":\"gpu.slice(0,60)+' '+await paint('$n',${2:-1})\",\"wait\":0},"; done
node "$(dirname "$0")/shot.mjs" "[${J%,}]" | grep -v favicon
