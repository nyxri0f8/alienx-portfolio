# bash tools/lab.sh out.jpg "query" "views json" "poses json" [w] [h]
node "$(dirname "$0")/shot.mjs" "[{\"url\":\"http://127.0.0.1:5192/lab.html?$2\",\"w\":${5:-1600},\"h\":${6:-800},\"until\":\"window.ok\",\"js\":\"shoot($3,$4)\",\"out\":\"$1\"}]"
