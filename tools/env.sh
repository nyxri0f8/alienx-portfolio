T=C:/Users/nyx41/AppData/Local/Temp/claude/s/011288651559/scratchpad; cd D:/code/portfolio-space; lab(){ bash tools/lab.sh "$T/$1" "${@:2}" | grep -v favicon; }
see(){ bash tools/see.sh "$@"; }; tile(){ o=$1; c=$2; w=$3; shift 3; F=""; for x in "$@"; do F="$F $T/$x.jpg"; done; python tools/tile.py $T/$o.jpg $c $w $F; }
