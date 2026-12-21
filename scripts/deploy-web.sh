#!/usr/bin/env bash
#
# 构建 ops-go-ui 并把 dist 发布到 Web 根目录（不再由 npm run build 隐式执行）。
#
# 用法：
#   bash scripts/deploy-web.sh                 # 默认 vite build
#   bash scripts/deploy-web.sh --mode development
#   WEB_ROOT=/data/ops/web bash scripts/deploy-web.sh
#
set -euo pipefail

cd "$(dirname "$0")/.."

MODE=""
if [[ "${1:-}" == "--mode" ]]; then
	MODE="${2:?--mode 需要参数：development | test | production}"
fi

WEB_ROOT="${WEB_ROOT:-/var/www/ops/web}"
DIST_DIR="$(pwd)/dist"

if [[ -n "$MODE" ]]; then
	npx vite build --mode "$MODE"
else
	npx vite build
fi

if [[ ! -d "$DIST_DIR" ]]; then
	echo "构建产物不存在：$DIST_DIR" >&2
	exit 1
fi

PARENT_DIR="$(dirname "$WEB_ROOT")"
if [[ ! -d "$PARENT_DIR" ]]; then
	mkdir -p -- "$PARENT_DIR" 2>/dev/null || {
		echo "无法创建发布目录的父目录：$PARENT_DIR" >&2
		exit 1
	}
fi
if [[ ! -w "$PARENT_DIR" ]]; then
	echo "无权限写入发布目录：$WEB_ROOT（请用有权限的用户执行，或通过 WEB_ROOT 指定目录）" >&2
	exit 1
fi

rm -rf -- "$WEB_ROOT"
mv -- "$DIST_DIR" "$WEB_ROOT"
echo "已发布到 $WEB_ROOT"
