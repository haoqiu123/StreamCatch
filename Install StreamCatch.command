#!/bin/zsh
set -eu
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
umask 077
cd "$(dirname "$0")"
base="$HOME/Library/Application Support/StreamCatch"
mkdir -p "$base"
engine=$(mktemp -d "$base/engine-XXXXXXXX")
trap 'if [[ ! -f "$engine/installed" ]]; then rm -rf "$engine"; fi' EXIT
case "$(uname -m)" in
  arm64) cpu=aarch64; digest=3bd0bed8be496ce15ab7cd4e6d0426a43d72c238c3e101a618f078b8204ce937 ;;
  x86_64) cpu=x86_64; digest=d09ad35535460dab4e0138ff7773c6d28694efa012898b5ae82d278e9d6f157d ;;
  *) echo "Unsupported CPU"; exit 1 ;;
esac
echo 'StreamCatch  •  1/3  Downloading Python / 下载运行环境'
url="https://github.com/astral-sh/python-build-standalone/releases/download/20261211/cpython-3.12.16%2B20261211-$cpu-apple-darwin-install_only_stripped.tar.gz"
curl -fL --proto '=https' --proto-redir '=https' --connect-timeout 30 --max-time 600 --retry 2 -o "$engine/runtime.tgz" "$url"
[[ "$(shasum -a 256 < "$engine/runtime.tgz" | cut -d ' ' -f1)" == "$digest" ]] || { echo 'SHA-256 mismatch'; exit 1; }
tar -xzf "$engine/runtime.tgz" -C "$engine"
rm "$engine/runtime.tgz"
"$engine/python/bin/python3" -I native/setup.py "$engine"
