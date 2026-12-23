cd /tmp/claude-0/s/244031554510/scratchpad
one(){ n=$(echo "$*"|tr ' ' _); s=$(date +%s); timeout 85 node $* > r_$n.txt 2>&1; echo "== $* exit $? $(( $(date +%s)-s ))s"; tail -${T:-6} r_$n.txt | cut -c1-330; }
export -f one; printf '%s\n' "$@" | xargs -P 4 -I{} bash -c 'one {}'
