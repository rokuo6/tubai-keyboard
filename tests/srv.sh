# 开着测试服务器跑一条命令，跑完就关
cd /tmp/claude-0/s/244031554510/scratchpad
python3 serve.py > serve.log 2>&1 & P=$!
trap 'kill $P 2>/dev/null' EXIT
for i in $(seq 40); do curl -s -o /dev/null http://127.0.0.1:8123/index.html && break; sleep .1; done
"$@"
