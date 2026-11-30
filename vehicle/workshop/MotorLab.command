#!/bin/zsh
# Double-click in Finder to run the workshop in a local Terminal window.
cd "${0:A:h}" || exit 1
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
export MOTORLAB_PORT=4173
page='http://127.0.0.1:4173/vehicle/workshop/index.html#parts?part=cooling&car=hev'
ready() {
  /usr/bin/curl -fsS --max-time 2 "http://127.0.0.1:4173/api/tutor/status" 2>/dev/null | /usr/bin/grep -q '"available"'
}
if ready; then
  /usr/bin/open "$page"
  exit $?
fi
if ! command -v node >/dev/null; then
  print '启动 Motor Lab 需要 Node.js 20 或更高版本。'
  exit 1
fi
(
  for attempt in {1..30}; do
    if ready; then
      /usr/bin/open "$page"
      break
    fi
    sleep 0.2
  done
) &
print '请保持此终端窗口打开。按 Control-C 可停止 Motor Lab。'
exec node tutor-server.mjs
