#!/bin/zsh
set -eu
base="$HOME/Library/Application Support"
cd "$base/StreamCatch"
[[ -f installed-engine ]] || { echo 'StreamCatch is not installed here.'; exit 1; }
for browser in 'Google/Chrome' 'Microsoft Edge' 'BraveSoftware/Brave-Browser' 'Chromium'; do
  file="$base/$browser/NativeMessagingHosts/com.streamcatch.helper.json"
  if [[ -f "$file" ]] && grep -Fq 'StreamCatch/engine-' "$file"; then rm "$file"; fi
done
for engine in engine-*(N/); do
  if [[ -f "$engine/installed" ]]; then rm -rf "$engine"; fi
done
rm -rf extension
rm -f installed-engine Start.html
echo 'StreamCatch removed. Downloaded videos are kept.'
