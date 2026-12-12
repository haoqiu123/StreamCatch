# Install and update StreamCatch

[简体中文](INSTALL.md) · [20 languages](../README.en.md)

| System | Run once | Installed extension folder |
| --- | --- | --- |
| [Windows 10/11 x64](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-Windows-x64.exe) | Run `StreamCatch-Windows-x64.exe` | `%LOCALAPPDATA%\StreamCatch\extension` |
| [macOS 13+](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-macOS.zip) | Unzip and double-click `Install StreamCatch.command` | `~/Library/Application Support/StreamCatch/extension` |

Setup downloads and verifies Python, yt-dlp, FFmpeg and Node.js from GitHub and PyPI. It registers a helper for your account and opens a local guide and the installed folder. No administrator access or Homebrew required. Windows needs the built-in curl and tar utilities. The Mac installer detects Intel or Apple silicon. The installers are unsigned and have no Apple notarization. Your system may warn or block execution. Use the [official release](https://github.com/haoqiu123/StreamCatch/releases/latest), check SHA256SUMS.txt and follow your device’s security requirements.

## Connect Chrome once

1. Open `chrome://extensions` in Chrome 120+. Edge and Brave users can try `edge://extensions` or `brave://extensions`.
2. Enable Developer mode. Click **Load unpacked** and select the **extension** folder shown above. On Mac, press ⇧⌘G in the folder picker to paste the path. Keep the installed folder in place.
3. Pin StreamCatch from the puzzle menu. Refresh your video page, play a few seconds and open the popup. Check for **Helper connected**.

StreamCatch is distributed as an unpacked extension. The browser requires you to load it manually. Setup leaves browser policies unchanged. The [extension-only ZIP](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-extension.zip) contains the folder with manifest.json. Full downloads and track merging require the helper.

## Use and troubleshoot

- Use the globe in the popup to choose your language. The preference is local. Chrome’s extension manager uses the browser language.
- Rename with the pencil and select the maximum quality. You can close the popup. Keep the browser running. The helper saves files in `Downloads/StreamCatch` under your home folder.
- For an expired link or missing title, refresh, play and rescan. On X, the extension can use the author or media ID when a caption cannot be matched. If a YouTube title is unavailable, the helper tries the media title.
- Grant session access in settings only when needed. Download only permitted content. DRM is unsupported. If the helper is offline, check setup finished, verify your extension path and reconnect.
- Finish downloads before upgrading. From 1.5 onward, rerun setup, reload the extension and refresh your video page. When moving from older versions, use **Load unpacked** on the new folder and check for version 1.5.0. Existing downloads are preserved.

## Uninstall

Remove the extension in the browser. Run `Uninstall StreamCatch.command` in the Mac package or `%LOCALAPPDATA%\StreamCatch\Uninstall.cmd` on Windows. This removes the per-user registration and new runtime. Saved videos and older, separately installed tools remain.
