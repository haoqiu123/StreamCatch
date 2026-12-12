# 安装与更新 StreamCatch

[English](INSTALL.en.md) · [20 种语言](../README.md)

## 选一个安装包

| 系统 | 首次安装 | 安装后的扩展目录 |
| --- | --- | --- |
| [Windows 10/11 x64](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-Windows-x64.exe) | 运行 `StreamCatch-Windows-x64.exe` | `%LOCALAPPDATA%\StreamCatch\extension` |
| [macOS 13 及以上](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-macOS.zip) | 解压，双击 `Install StreamCatch.command` | `~/Library/Application Support/StreamCatch/extension` |

安装器会从 GitHub 和 PyPI 下载、校验并配置独立的 Python、yt-dlp、FFmpeg 和 Node.js，注册当前用户的本地助手，再打开本机引导页和扩展所在文件夹。无需预装 Homebrew，也无需管理员权限。Windows 需要系统自带的 curl 和 tar。Mac 包会自动识别 Apple 芯片或 Intel。安装包尚未签名或公证，系统可能提示未知发布者或阻止运行。请从本仓库的 [Releases](https://github.com/haoqiu123/StreamCatch/releases/latest) 下载并核对同页 SHA256SUMS.txt，遵守设备的安全要求。

## 首次连接浏览器

1. Chrome 120+ 打开 `chrome://extensions`。Edge 和 Brave 可尝试 `edge://extensions` 和 `brave://extensions`。
2. 打开「开发者模式」，点击「加载已解压的扩展程序」，选择上表中的 **extension** 文件夹。Mac 在选择窗口按 ⇧⌘G 可以粘贴路径。请保留这个目录。
3. 从拼图菜单固定 StreamCatch。重新打开视频页，播放几秒后点击插件。确认「本地助手已连接」。

本项目未上架 Chrome 应用商店。浏览器要求用户手动加载开发者版本，安装器不会修改浏览器策略或自动启用扩展。另有[仅扩展 ZIP](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-extension.zip)，解压后选含 manifest.json 的文件夹。完整下载与音画合并需要助手。

## 使用和排错

- 语言默认跟随浏览器。点右上角的地球图标即可切换，设置会保存在本机。浏览器扩展管理页上的名称跟随浏览器语言。
- 点铅笔可改文件名，默认下载最佳画质。关闭弹窗后队列仍会继续，请保持浏览器运行。文件保存在用户主目录下的 `Downloads/StreamCatch`。
- 若标题没显示或链接失效，请刷新原网页并播放，再点「重新检测」。X 按媒体 ID 对应帖子。如果没有可确认的文字，使用作者或视频 ID。助手会在无法取得 YouTube 标题时尝试用媒体本身的标题命名。
- 需要登录时，在齿轮设置中按需授权。只下载有权保存的内容，不支持 DRM。若助手未连接，请查看安装器是否下载完成，确认文件夹位置后重新连接。
- 升级前请先等下载结束。1.5 起可重新运行安装器，然后在扩展管理页点「重新加载」并刷新视频页。从旧版迁移时，请用「加载已解压的扩展程序」选择新路径，确认版本为 1.5.0。旧下载文件不受影响。

## 卸载

在浏览器移除扩展。Mac 运行安装包中的 `Uninstall StreamCatch.command`，Windows 运行 `%LOCALAPPDATA%\StreamCatch\Uninstall.cmd`。此操作会移除当前用户的助手注册与新版运行目录，保留已下载的视频和旧版独立安装的工具。
