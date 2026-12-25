# bash tools/live.sh "what changed"  — builds the site and puts it on nyx.fitti.in (and the nyxri0f8.github.io mirror)
set -e; cd "$(dirname "$0")/.."; npx vite build | tail -1; D=$(mktemp -d); git clone -q --depth 1 https://github.com/nyxri0f8/nyxri0f8.github.io.git "$D"; W=$PWD
cd "$D"; git config core.autocrlf false; git config user.name "$(git -C "$W" config user.name)"; git config user.email "$(git -C "$W" config user.email)"
cp README.md .keep-readme; git rm -rfq .; cp -r "$W/dist/." .; mv .keep-readme README.md; touch .nojekyll; git add -A
if git diff --cached --quiet; then echo "nothing changed, the live site is already this version"; else git commit -qm "${1:-Update the site}"; git push -q origin HEAD:main; fi
ssh nyxserver 'git -C ~/nyxserver/srv/sites/portfolio pull -q --ff-only; git -C ~/nyxserver/srv/sites/portfolio log --oneline | head -1'
