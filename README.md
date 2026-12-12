# StreamCatch

[English](README.en.md) · **简体中文** · [繁體中文](docs/i18n/README.zh-TW.md) · [日本語](docs/i18n/README.ja.md) · [한국어](docs/i18n/README.ko.md) · [Français](docs/i18n/README.fr.md) · [Deutsch](docs/i18n/README.de.md) · [Español](docs/i18n/README.es.md) · [Português](docs/i18n/README.pt-BR.md) · [Русский](docs/i18n/README.ru.md) · [Italiano](docs/i18n/README.it.md) · [Nederlands](docs/i18n/README.nl.md) · [Türkçe](docs/i18n/README.tr.md) · [العربية](docs/i18n/README.ar.md) · [हिन्दी](docs/i18n/README.hi.md) · [ไทย](docs/i18n/README.th.md) · [Tiếng Việt](docs/i18n/README.vi.md) · [Bahasa Indonesia](docs/i18n/README.id.md) · [Polski](docs/i18n/README.pl.md) · [Svenska](docs/i18n/README.sv.md)

识别网页视频，合并音画并保存为本地 MP4。

**[Windows 10/11 x64](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-Windows-x64.exe) · [macOS 13+ (Apple silicon / Intel)](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-macOS.zip)** · [仅下载扩展](https://github.com/haoqiu123/StreamCatch/releases/latest/download/StreamCatch-extension.zip)

## 安装

首次运行会自动准备 Python、yt-dlp、FFmpeg 和 Node.js，无需 Homebrew 或管理员权限。安装包尚未签名，系统可能提示确认来源。

1. Windows 直接运行安装程序。Mac 解压后双击 `Install StreamCatch.command`。安装时需要联网。
2. 在 Chrome 打开 `chrome://extensions`，开启「开发者模式」，点击「加载已解压的扩展程序」，选择安装器选中的 extension 文件夹。
3. 播放视频，打开 StreamCatch，按需改名、选择最高画质并点击「下载」。下载期间请保持浏览器运行。

## 语言

点击弹窗顶部的地球图标选择语言，偏好会保存在本机。

![StreamCatch 1.5.0 弹窗，示例数据](docs/images/popup.png)

## 使用指南

标题会按视频或帖子匹配。YouTube 播放列表切换时会重新识别，X 引用帖与原帖分别处理。点铅笔图标可改名。

- 文件保存在本机 · `Downloads/StreamCatch` · MP4 (H.264 / AAC)
- 关闭弹窗后，下载仍会继续
- 经你授权后，仅将匹配的 Cookie 交给本地助手。
- 刷新原网页，播放视频后重新检测。
- 不支持受 DRM 保护的视频。请仅保存你有权下载的内容。

[安装、更新与卸载](docs/INSTALL.md) · [隐私与权限](docs/PRIVACY.md) · [开发与贡献](docs/DEVELOPMENT.md) · [MIT](LICENSE)
