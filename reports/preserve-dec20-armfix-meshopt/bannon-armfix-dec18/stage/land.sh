#!/bin/bash
set -e
export GIT_DIR=$HOME/workspace/bannon-next-dec18/.git GIT_INDEX_FILE=/tmp/armfix-index2
cd $HOME/workspace/bannon-armfix-dec18
TREE=$(git write-tree); echo "TREE=$TREE"
git diff-tree --stat 6179bf5fcefc9a48a7dc1b60138fb802966abfc4 $TREE
export GIT_AUTHOR_NAME=mhvnsnt GIT_AUTHOR_EMAIL=fmmg.mars@gmail.com GIT_COMMITTER_NAME=mhvnsnt GIT_COMMITTER_EMAIL=fmmg.mars@gmail.com
COMMIT=$(git commit-tree $TREE -p 6179bf5fcefc9a48a7dc1b60138fb802966abfc4 -F stage/commit-msg.txt)
echo "COMMIT=$COMMIT"
CUR=$(git ls-remote https://github.com/mhvnsnt/Bannon-game.git refs/heads/main | cut -f1)
echo "ORIGIN_BEFORE=$CUR"
if [ "$CUR" != "6179bf5fcefc9a48a7dc1b60138fb802966abfc4" ]; then echo "ABORT origin moved"; exit 3; fi
git push https://github.com/mhvnsnt/Bannon-game.git $COMMIT:refs/heads/main
echo "ORIGIN_AFTER=$(git ls-remote https://github.com/mhvnsnt/Bannon-game.git refs/heads/main | cut -f1)"
