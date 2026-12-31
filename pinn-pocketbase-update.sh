#!/bin/sh
# ─────────────────────────────────────────────────────────────
#  pinn. – PocketBase update (run by hand on the NAS via SSH)
#
#  What it does:
#   1. Reads the current PocketBase version from docker-compose.yaml ("x-pocketbase-version").
#   2. Asks for the new version (or takes it as the first argument) and checks that it exists on GitHub.
#   3. Backs up pb_data, pb_hooks, pb_public, konfig, caddy, docker-compose.yaml and .env
#      to backups/pinn_YYYY-MM-DD_HHMM_vor-pocketbase.tar.gz (databases copied while pinn. is stopped).
#   4. Writes the new version into docker-compose.yaml, builds the image and starts the container "pocketbase".
#   5. Waits for /api/health and shows error lines from the log (hooks that failed to load etc.).
#   6. If something went wrong: offers to go back to the old version (old docker-compose.yaml + rebuild).
#
#  Usage (in the project folder, i.e. the folder with docker-compose.yaml):
#     sudo sh pinn-pocketbase-update.sh            asks for the version
#     sudo sh pinn-pocketbase-update.sh 0.41.0     update to 0.41.0
#     sudo sh pinn-pocketbase-update.sh --check    only check the running version (health + log), change nothing
#
#  Not for image operation (Portainer stack): there PocketBase comes with the pinn image.
# ─────────────────────────────────────────────────────────────

set -u
umask 077

# Project folder = folder of this script, unless PINN_PROJEKT is set
P=${PINN_PROJEKT:-$(cd "$(dirname "$0")" && pwd)}
C="$P/docker-compose.yaml"
B="$P/backups"
PB=${PINN_PB_CONTAINER:-pocketbase}
PORT=${PINN_PB_PORT:-8090}
WAIT=${PINN_PB_WARTEN:-120}

red()  { printf '\033[31m%s\033[0m\n' "$*"; }
green(){ printf '\033[32m%s\033[0m\n' "$*"; }
yellow() { printf '\033[33m%s\033[0m\n' "$*"; }
abort() { red "已中止：$*"; exit 1; }

ask() {  # ask <text> -> 0 for yes
  printf '%s [y/n] ' "$1"
  read -r A || return 1
  case "$A" in y|Y|yes|YES|是|j|J|ja|Ja|JA) return 0 ;; *) return 1 ;; esac
}

# ── Preconditions ────────────────────────────────────────────
[ -f "$C" ] || abort "在 $P 中未找到 docker-compose.yaml —— 本脚本需放在 pinn 项目目录内（与 docker-compose.yaml 同级）。"
command -v docker >/dev/null 2>&1 || abort "未安装 Docker，或未找到 docker 命令。"
docker info >/dev/null 2>&1 || abort "无权访问 Docker —— 请使用 sudo 运行：sudo sh pinn-pocketbase-update.sh"
if docker compose version >/dev/null 2>&1; then DC="docker compose"
elif command -v docker-compose >/dev/null 2>&1; then DC="docker-compose"
else abort "未找到“docker compose”或“docker-compose”命令。"; fi
cd "$P" || abort "无法进入目录 $P。"

# Current version from the YAML anchor line: x-pocketbase-version: &pb-version "0.40.3"
read_version() {
  sed -n 's/^x-pocketbase-version:[^"]*"\([^"]*\)".*/\1/p' "$C" | head -n 1
}
OLD=$(read_version)
[ -n "$OLD" ] || abort "docker-compose.yaml 中缺少“x-pocketbase-version”行（pinn 版本低于 1.100？）。"

valid() { echo "$1" | grep -Eq '^[0-9]+\.[0-9]+\.[0-9]+$'; }

# Version comparison: 0 if $1 < $2 (number by number)
older() {
  [ "$1" = "$2" ] && return 1
  K=$(printf '%s\n%s\n' "$1" "$2" | sort -t. -k1,1n -k2,2n -k3,3n | head -n 1)
  [ "$K" = "$1" ]
}

# Health check of the running container
healthy() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsS -m 5 "http://127.0.0.1:$PORT/api/health" >/dev/null 2>&1
  elif command -v wget >/dev/null 2>&1; then
    wget -q -T 5 -O /dev/null "http://127.0.0.1:$PORT/api/health" 2>/dev/null
  else
    docker exec "$PB" wget -qO- http://127.0.0.1:80/api/health >/dev/null 2>&1
  fi
}

wait_ready() {  # waits up to $WAIT seconds for /api/health
  N=0
  printf '正在等待 PocketBase 就绪'
  while [ "$N" -lt "$WAIT" ]; do
    if healthy; then echo " ok"; return 0; fi
    # container gone (crash loop) -> no point in waiting longer
    Z=$(docker inspect -f '{{.State.Status}}' "$PB" 2>/dev/null)
    if [ "$Z" = "exited" ] || [ "$Z" = "dead" ]; then echo; return 1; fi
    printf '.'; sleep 3; N=$((N + 3))
  done
  echo; return 1
}

# Shows error lines from the log since $1 (e.g. "5m" or a timestamp); returns 0 if there were none
check_log() {
  L=$(docker logs --since "$1" "$PB" 2>&1)
  F=$(echo "$L" | grep -iE 'error|fehler|fehlgeschlagen|failed|panic|exception|cannot|unable|undefined|not a function|SyntaxError|TypeError|ReferenceError' \
      | grep -viE 'level=info|0 error|errors?: *0|ohne fehler' | head -n 40)
  if [ -n "$F" ]; then
    yellow "容器“$PB”日志中出现异常行："
    echo "$F" | sed 's/^/   /'
    return 1
  fi
  green "容器“$PB”日志中未发现错误。"
  return 0
}

running_version() {
  docker exec "$PB" pocketbase --version 2>/dev/null | sed -n 's/.*version \([0-9][0-9.]*\).*/\1/p' | head -n 1
}

# ── Only check ───────────────────────────────────────────────
if [ "${1:-}" = "--check" ] || [ "${1:-}" = "pruefen" ]; then
  echo "docker-compose.yaml 记录的 PocketBase 版本：$OLD · 实际运行版本：$(running_version || echo '?')"
  OK=0
  if healthy; then green "PocketBase 健康检查正常（/api/health）。"; else red "PocketBase 在端口 $PORT 上无响应。"; OK=1; fi
  check_log 30m || OK=1
  exit $OK
fi

# ── Target version ───────────────────────────────────────────
echo "pinn. – PocketBase 核心升级工具"
echo "项目目录：            $P"
echo "当前版本：            $OLD"
NEW=${1:-}
if [ -z "$NEW" ]; then
  echo "Neue Versionen: https://github.com/pocketbase/pocketbase/releases"
  printf '请输入新版本号（例如 0.41.0）：'
  read -r NEW || NEW=""
fi
NEW=$(echo "$NEW" | sed 's/^[vV]//; s/[[:space:]]//g')
valid "$NEW" || abort "“$NEW”不是有效的版本号（格式应为 x.y.z，例如 0.41.0）。"
[ "$NEW" = "$OLD" ] && { yellow "版本 $NEW 已是当前配置版本 —— 无需更改。（仅做健康检查：sudo sh pinn-pocketbase-update.sh --check）"; exit 0; }

if older "$NEW" "$OLD"; then
  yellow "警告：$NEW 低于当前版本 $OLD！降级可能导致数据库无法读取。"
  ask "仍要继续降级吗？" || abort "已按你的选择取消操作。"
fi
OLD_MINOR=$(echo "$OLD" | cut -d. -f1-2); NEW_MINOR=$(echo "$NEW" | cut -d. -f1-2)
if [ "$OLD_MINOR" != "$NEW_MINOR" ]; then
  yellow "跨版本升级（$OLD_MINOR → $NEW_MINOR）：PocketBase 大版本更新可能变动 pinn. 服务端钩子依赖的接口。"
  yellow "建议先阅读官方更新说明：https://github.com/pocketbase/pocketbase/releases/tag/v$NEW"
fi

# Does the release exist? (only if the NAS has curl/wget; the build would fail later anyway)
URL="https://github.com/pocketbase/pocketbase/releases/download/v$NEW/checksums.txt"
FOUND=""
if command -v curl >/dev/null 2>&1; then curl -fsSL -m 20 -o /dev/null "$URL" 2>/dev/null && FOUND=1 || FOUND=0
elif command -v wget >/dev/null 2>&1; then wget -q -T 20 -O /dev/null "$URL" 2>/dev/null && FOUND=1 || FOUND=0; fi
[ "$FOUND" = 0 ] && abort "GitHub 上未找到 PocketBase $NEW（或当前服务器无法访问外网），请核对版本号。"

ask "确认将 PocketBase 从 $OLD 升级到 $NEW 吗？升级过程中 pinn. 将短暂不可用几分钟。" || abort "已按你的选择取消操作。"

# ── Backup ───────────────────────────────────────────────────
mkdir -p "$B"
TS=$(date +%Y-%m-%d_%H%M)
BACKUP="$B/pinn_${TS}_vor-pocketbase.tar.gz"
[ -e "$BACKUP" ] && BACKUP="$B/pinn_${TS}_vor-pocketbase-$(date +%S).tar.gz"
cp -p "$C" "$C.vor-$NEW" || abort "无法备份 docker-compose.yaml 副本。"

echo "正在停止 PocketBase 容器以进行数据备份……"
docker stop -t 30 "$PB" >/dev/null 2>&1
LIST=""
for X in pb_data pb_public pb_hooks konfig caddy/Caddyfile docker-compose.yaml .env; do
  [ -e "$P/$X" ] && LIST="$LIST $X"
done
echo "备份文件：$(basename "$BACKUP")"
# shellcheck disable=SC2086
if ! tar -czf "$BACKUP.part" -C "$P" --exclude='pb_data/backups' $LIST 2>/dev/null; then
  rm -f "$BACKUP.part"
  docker start "$PB" >/dev/null 2>&1
  rm -f "$C.vor-$NEW"
  abort "备份打包失败（请检查 NAS 磁盘剩余空间）。未做任何更改，pinn. 已重新启动。"
fi
mv "$BACKUP.part" "$BACKUP"
chmod 600 "$BACKUP" 2>/dev/null
green "备份完成（大小 $(du -h "$BACKUP" | cut -f1)）。"

# ── Switch version ───────────────────────────────────────────
write_version() {  # write_version <version>
  sed "s/^\(x-pocketbase-version:[^\"]*\"\)[^\"]*\(\".*\)$/\1$1\2/" "$C" > "$C.tmp" && mv "$C.tmp" "$C"
  chmod 644 "$C" 2>/dev/null
  [ "$(read_version)" = "$1" ]
}

build_start() {
  echo "正在重新构建镜像（从 GitHub 下载 PocketBase 并校验 SHA256 校验和）……"
  $DC build pocketbase || return 1
  $DC up -d pocketbase || return 1
}

go_back() {
  yellow "正在回退到 PocketBase $OLD……"
  cp -p "$C.vor-$NEW" "$C"
  if build_start && wait_ready; then
    green "PocketBase $OLD 已恢复运行。"
  else
    red "旧版本也无法启动！请手动恢复备份："
    echo "   $DC down"
    echo "   tar -xzf backups/$(basename "$BACKUP")"
    echo "   $DC up -d"
  fi
  echo "原配置备份保留在：docker-compose.yaml.vor-$NEW"
}

write_version "$NEW" || { cp -p "$C.vor-$NEW" "$C"; docker start "$PB" >/dev/null 2>&1; abort "无法将新版本号写入 docker-compose.yaml。"; }
green "docker-compose.yaml: $OLD → $NEW"

START=$(date -u +%Y-%m-%dT%H:%M:%SZ)
if ! build_start; then
  red "使用 $NEW 构建或启动镜像失败。"
  go_back
  exit 1
fi

# ── Check ────────────────────────────────────────────────────
ERRORS=0
if wait_ready; then
  green "PocketBase 健康检查通过。"
else
  red "PocketBase 启动失败或健康检查无响应。"
  ERRORS=2
fi
sleep 5
check_log "$START" || [ "$ERRORS" -gt 0 ] || ERRORS=1
RUNNING=$(running_version)
[ -n "$RUNNING" ] && echo "当前运行版本：$RUNNING"
if [ -n "$RUNNING" ] && [ "$RUNNING" != "$NEW" ]; then red "实际运行的版本是 $RUNNING，而不是期望的 $NEW。"; ERRORS=2; fi

if [ "$ERRORS" = 0 ]; then
  green "升级完成：PocketBase $NEW 运行正常，日志无报错。"
  echo "请打开 pinn. 试一下登录、任务和购物清单等常用功能。"
  echo "备份包：backups/$(basename "$BACKUP") · 原配置：docker-compose.yaml.vor-$NEW"
  exit 0
fi

if [ "$ERRORS" = 2 ]; then
  if ask "是否立即回退到旧版本 $OLD？"; then go_back; exit 1; fi
else
  yellow "PocketBase $NEW 正在运行，但日志中有异常行（见上方）。"
  yellow "如果 App 各项功能使用正常可以保留；否则建议回退。"
  if ask "现在回退到旧版本 $OLD 吗？"; then go_back; exit 1; fi
fi
echo "稍后手动回退命令：cp docker-compose.yaml.vor-$NEW docker-compose.yaml && $DC up -d --build pocketbase"
exit 1
